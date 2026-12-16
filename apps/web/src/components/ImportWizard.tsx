import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, get } from '../lib/api';
import { invalidateAll } from '../lib/queries';
import { useUI } from '../lib/store';
import { bridgeFetch, download } from '../lib/upload';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Empty,
  Field,
  Icon,
  Input,
  Modal,
  PageHeader,
  Select,
} from './ui';
import { timeAgo } from '../lib/helpers';

const FIELD_LABELS: Record<string, string> = {
  title: 'Title',
  status: 'Status',
  score: 'Score',
  tags: 'Tags',
  season: 'Season',
  current: 'Currently on',
  consumed: 'Watched up to',
  youtubeLink: 'YouTube link',
  link: 'Link',
  sources: 'Method / platform',
  general: 'General notes',
  extra1: 'Extra notes 1 (left off)',
  extra2: 'Extra notes 2',
  otherLinks: 'Other links',
  category: 'Category',
};

interface SheetPlan {
  name: string;
  skipped?: string;
  library: 'reading' | 'watching' | null;
  libraryDetected: string | null;
  headerRow: number;
  rows: number;
  categoryName: string;
  categoryExists: boolean;
  mapping: { col: number; header: string; field: string | null }[];
}
interface Warning {
  code: string;
  sheet: string;
  row?: number;
  title?: string;
  message: string;
}
interface Preview {
  importId: string;
  fileName: string;
  sheets: SheetPlan[];
  newCategories: { library: string; name: string }[];
  counts: { create: number; update: number; unchanged: number; skipped: number };
  warnings: Warning[];
  summary: {
    entries: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    distinctTagsRaw: number;
    distinctTagsNormalized: number;
  };
  tagSuggestions: { from: string; to: string }[];
}
interface Report {
  importId: string;
  undoToken: string;
  counts: Record<string, number>;
  warnings: Warning[];
  tagSuggestions: { from: string; to: string }[];
}
interface Options {
  strategy: 'skip' | 'fill' | 'overwrite' | 'keep_both';
  sheets: Record<
    string,
    {
      include?: boolean;
      library?: 'reading' | 'watching';
      category?: string;
      mapping?: (string | null)[];
    }
  >;
  statusMap: Record<string, string>;
}

const STEPS = ['Choose file', 'Review mapping', 'Warnings & duplicates', 'Import', 'Report'];

function Stepper({ step }: { step: number }) {
  return (
    <ol className="stepper" aria-label="Import steps">
      {STEPS.map((s, i) => (
        <li
          key={s}
          aria-current={i === step ? 'step' : undefined}
          className={i < step ? 'done' : ''}
        >
          <span className="step-num" aria-hidden="true">
            {i < step ? <Icon name="check" size={13} strokeWidth={3} /> : i + 1}
          </span>
          <span className="step-label">{s}</span>
          {i < step && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  );
}

function Backups() {
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const list = useQuery({
    queryKey: ['backups'],
    queryFn: () => get<{ name: string; size: number; createdAt: string }[]>('/backups'),
  });
  const create = async () => {
    setBusy(true);
    try {
      await api('POST', '/backups');
      void qc.invalidateQueries({ queryKey: ['backups'] });
      toast({ tone: 'success', message: 'Backup created' });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  const restore = async (name: string) => {
    setBusy(true);
    try {
      await api('POST', '/backup/restore', { name });
      invalidateAll(qc);
      void qc.invalidateQueries({ queryKey: ['backups'] });
      toast({ tone: 'success', message: 'Backup restored' });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  };
  return (
    <Card
      title="Backups"
      icon="backup"
      description="The vault: automatic snapshots happen on launch, before imports and before bulk deletes."
      action={
        <Button size="sm" icon="plus" loading={busy && !confirming} onClick={() => void create()}>
          Back up now
        </Button>
      }
    >
      {list.data?.length === 0 ? (
        <Empty compact icon="backup" title="No backups yet">
          Snapshots are listed here once there are any.
        </Empty>
      ) : (
        <ul className="mgr-list backup-list">
          {(list.data ?? []).map((b) => (
            <li key={b.name} className="mgr-row">
              <Icon name="file" size={16} className="muted" />
              <span className="backup-name truncate" title={b.name}>
                {b.name}
              </span>
              <span className="backup-meta">
                {b.createdAt ? `${timeAgo(b.createdAt)} · ` : ''}
                {(b.size / 1024).toFixed(0)} KB
              </span>
              <span className="mgr-actions">
                <Button size="sm" icon="undo" onClick={() => setConfirming(b.name)}>
                  Restore
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {confirming && (
        <Modal
          size="sm"
          title="Restore this backup?"
          description="Your current data is backed up first, so you can switch back."
          onClose={() => setConfirming(null)}
          footer={
            <>
              <Button onClick={() => setConfirming(null)}>Cancel</Button>
              <Button
                variant="primary"
                icon="undo"
                loading={busy}
                onClick={() => void restore(confirming)}
              >
                Restore
              </Button>
            </>
          }
        >
          <code className="error-code">{confirming}</code>
        </Modal>
      )}
    </Card>
  );
}

function ExportPanel() {
  const toast = useUI((s) => s.toast);
  const dl = (path: string, name: string) =>
    download(path, name).catch((e) => toast({ tone: 'error', message: (e as Error).message }));
  const files: { lib: string; icon: 'book' | 'video'; items: [string, string, string][] }[] = [
    {
      lib: 'Reading',
      icon: 'book',
      items: [
        ['Excel', '/export/xlsx?library=reading', 'reading.xlsx'],
        ['CSV', '/export/csv?library=reading', 'reading.csv'],
      ],
    },
    {
      lib: 'Watching',
      icon: 'video',
      items: [
        ['Excel', '/export/xlsx?library=watching', 'watching.xlsx'],
        ['CSV', '/export/csv?library=watching', 'watching.csv'],
      ],
    },
  ];
  return (
    <Card
      title="Export"
      icon="upload"
      description="Excel keeps your original layout, colours and dropdowns. CSV opens cleanly anywhere."
    >
      <div className="export-grid">
        {files.map((f) => (
          <div key={f.lib} className="export-tile">
            <span className="export-head">
              <Icon name={f.icon} size={16} /> {f.lib}
            </span>
            <span className="export-actions">
              {f.items.map(([kind, path, name]) => (
                <Button key={kind} size="sm" onClick={() => void dl(path, name)}>
                  {f.lib} .{kind === 'Excel' ? 'xlsx' : 'csv'}
                </Button>
              ))}
            </span>
          </div>
        ))}
        <div className="export-tile">
          <span className="export-head">
            <Icon name="backup" size={16} /> Everything
          </span>
          <span className="export-actions">
            <Button
              size="sm"
              variant="subtle"
              onClick={() => void dl('/export/json', 'backup.zip')}
            >
              Full backup (.zip)
            </Button>
          </span>
        </div>
      </div>
      <p className="export-templates">
        Empty templates:{' '}
        <button
          type="button"
          className="text-link"
          onClick={() => void dl('/export/csv-template?library=reading', 'reading-template.csv')}
        >
          reading CSV
        </button>
        {' · '}
        <button
          type="button"
          className="text-link"
          onClick={() => void dl('/export/csv-template?library=watching', 'watching-template.csv')}
        >
          watching CSV
        </button>
      </p>
    </Card>
  );
}

export function ImportPage() {
  const { toast, set } = useUI();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [importId, setImportId] = useState<string | null>(null);
  const [opts, setOpts] = useState<Options>({ strategy: 'fill', sheets: {}, statusMap: {} });
  const [preview, setPreview] = useState<Preview | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  const fail = (e: unknown) => toast({ tone: 'error', message: (e as Error).message });
  const runPreview = async (id: string, o: Options) => {
    setBusy(true);
    try {
      setPreview(await api<Preview>('POST', '/import/preview', { importId: id, options: o }));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    if (importId && step >= 1 && step <= 3) void runPreview(importId, opts);
  }, [opts, importId]);

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const { importId: id } = await bridgeFetch(file);
      setImportId(id);
      const fresh: Options = { strategy: 'fill', sheets: {}, statusMap: {} };
      setOpts(fresh);
      await runPreview(id, fresh);
      setStep(1);
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };
  const commit = async () => {
    if (!importId) return;
    setBusy(true);
    try {
      setReport(await api<Report>('POST', '/import/commit', { importId, options: opts }));
      invalidateAll(qc);
      setStep(4);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const undo = async () => {
    if (!report) return;
    try {
      await api('POST', `/import/undo/${report.undoToken}`);
      invalidateAll(qc);
      toast({ message: 'Import undone' });
      reset();
    } catch (e) {
      fail(e);
    }
  };
  const reset = () => {
    setStep(0);
    setImportId(null);
    setPreview(null);
    setReport(null);
  };
  const patchSheet = (name: string, p: Options['sheets'][string]) =>
    setOpts((o) => ({ ...o, sheets: { ...o.sheets, [name]: { ...o.sheets[name], ...p } } }));
  const unknownStatuses = [
    ...new Set(
      (preview?.warnings ?? [])
        .filter((w) => w.code === 'UNKNOWN_STATUS')
        .map((w) => /"(.+?)"/.exec(w.message)?.[1])
        .filter(Boolean) as string[],
    ),
  ];
  const importable = (preview?.counts.create ?? 0) + (preview?.counts.update ?? 0);

  const [dragging, setDragging] = useState(false);

  return (
    <div className="page-pad">
      <div className="screen">
        <PageHeader
          title="Import & export"
          description="The bindery: bring in your spreadsheets, download copies, and manage backups."
        >
          <Stepper step={step} />
        </PageHeader>

        {step === 0 && (
          <label
            className={`dropzone ${dragging ? 'is-dragging' : ''} ${busy ? 'is-busy' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files[0];
              if (f) void upload(f);
            }}
          >
            <span className="dropzone-icon" aria-hidden="true">
              <Icon name={busy ? 'loader' : 'upload'} size={28} className={busy ? 'spin' : ''} />
            </span>
            <strong className="dropzone-title">
              {busy ? 'Reading your file…' : 'Drop a spreadsheet here, or click to choose'}
            </strong>
            <span className="dropzone-hint">
              .xlsx, .xlsm, .csv or .tsv. Each sheet becomes a category; re-importing is safe
              because existing titles are matched, never duplicated.
            </span>
            <input
              type="file"
              accept=".xlsx,.xlsm,.csv,.tsv"
              hidden
              onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])}
            />
          </label>
        )}

        {step === 1 && preview && (
          <>
            <Card
              title={preview.fileName}
              icon="file"
              description={`${preview.summary.entries} rows found in ${preview.sheets.length} sheet${preview.sheets.length === 1 ? '' : 's'}. Check how each sheet and column will be read.`}
            >
              <div className="sheets">
                {preview.sheets.map((s) => {
                  const o = opts.sheets[s.name] ?? {};
                  const include = o.include !== false && !s.skipped;
                  return (
                    <details key={s.name} className="sheet" open={!s.skipped && s.rows > 0}>
                      <summary>
                        <Checkbox
                          aria-label={`Include ${s.name}`}
                          checked={include}
                          disabled={!!s.skipped && s.skipped !== 'Excluded' && !s.library}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => patchSheet(s.name, { include: e.target.checked })}
                        />
                        <strong className="sheet-name">{s.name}</strong>
                        <span className="sheet-meta">
                          {s.skipped ? s.skipped : `${s.rows} rows · header row ${s.headerRow}`}
                        </span>
                        {!s.skipped && (
                          <Badge tone={s.categoryExists ? 'neutral' : 'primary'}>
                            {s.categoryExists ? 'Existing category' : 'New category'}
                          </Badge>
                        )}
                        <Icon name="chevron-down" size={16} className="sheet-caret" />
                      </summary>
                      <div className="sheet-body">
                        <div className="row2">
                          <Field label="Library">
                            {(a) => (
                              <Select
                                {...a}
                                value={s.library ?? ''}
                                onChange={(e) =>
                                  patchSheet(s.name, { library: e.target.value as 'reading' })
                                }
                              >
                                <option value="" disabled>
                                  Choose…
                                </option>
                                <option value="reading">Reading</option>
                                <option value="watching">Watching</option>
                              </Select>
                            )}
                          </Field>
                          <Field label="Category">
                            {(a) => (
                              <Input
                                {...a}
                                value={o.category ?? s.categoryName}
                                onChange={(e) => patchSheet(s.name, { category: e.target.value })}
                              />
                            )}
                          </Field>
                        </div>
                        <div className="table-wrap">
                          <table className="maptable">
                            <thead>
                              <tr>
                                <th scope="col">Spreadsheet column</th>
                                <th scope="col">Import as</th>
                              </tr>
                            </thead>
                            <tbody>
                              {s.mapping.map((m) => (
                                <tr key={m.col}>
                                  <td>{m.header || <span className="muted">(unlabeled)</span>}</td>
                                  <td>
                                    <Select
                                      className="sm"
                                      aria-label={`Map ${m.header || 'column ' + (m.col + 1)}`}
                                      value={
                                        (o.mapping ?? s.mapping.map((x) => x.field))[m.col] ?? ''
                                      }
                                      onChange={(e) => {
                                        const base = o.mapping ?? s.mapping.map((x) => x.field);
                                        const next = [...base];
                                        next[m.col] = e.target.value || null;
                                        patchSheet(s.name, { mapping: next });
                                      }}
                                    >
                                      <option value="">Ignore</option>
                                      {Object.entries(FIELD_LABELS).map(([k, v]) => (
                                        <option key={k} value={k}>
                                          {v}
                                        </option>
                                      ))}
                                    </Select>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            </Card>
            <div className="wizard-nav">
              <Button variant="ghost" onClick={reset}>
                Cancel
              </Button>
              <Button variant="primary" iconRight="chevron-right" onClick={() => setStep(2)}>
                Next: warnings
              </Button>
            </div>
          </>
        )}

        {step === 2 && preview && (
          <>
            <Card
              title="What will happen"
              icon="activity"
              action={busy ? <Badge icon="loader">Updating…</Badge> : undefined}
            >
              <div className="import-stats">
                <div className="import-stat tone-success">
                  <strong>{preview.counts.create}</strong> new
                </div>
                <div className="import-stat tone-info">
                  <strong>{preview.counts.update}</strong> updated
                </div>
                <div className="import-stat">
                  <strong>{preview.counts.unchanged}</strong> unchanged
                </div>
                <div className="import-stat">
                  <strong>{preview.counts.skipped}</strong> skipped
                </div>
              </div>
              <p className="card-empty">
                {preview.summary.distinctTagsRaw} tags as written ·{' '}
                {preview.summary.distinctTagsNormalized} after merging different capitalisation
              </p>
              <Field
                className="strategy-field"
                label="When a title already exists"
                hint="Fill only adds what's missing, so your edits in the app are never lost."
              >
                {(a) => (
                  <Select
                    {...a}
                    value={opts.strategy}
                    onChange={(e) =>
                      setOpts((o) => ({ ...o, strategy: e.target.value as Options['strategy'] }))
                    }
                  >
                    <option value="fill">Fill empty fields only (recommended)</option>
                    <option value="skip">Skip it</option>
                    <option value="overwrite">Overwrite with the spreadsheet values</option>
                    <option value="keep_both">Keep both</option>
                  </Select>
                )}
              </Field>
            </Card>
            {unknownStatuses.length > 0 && (
              <Card
                title="Unrecognised statuses"
                icon="warning"
                description="Pick what each of these should mean. Unmapped ones become Planned."
              >
                <ul className="mgr-list">
                  {unknownStatuses.map((raw) => (
                    <li key={raw} className="mgr-row">
                      <span className="chip">{raw}</span>
                      <Icon name="chevron-right" size={14} className="muted" />
                      <Select
                        className="sm"
                        aria-label={`Status for ${raw}`}
                        value={opts.statusMap[raw] ?? ''}
                        onChange={(e) =>
                          setOpts((o) => ({
                            ...o,
                            statusMap: { ...o.statusMap, [raw]: e.target.value },
                          }))
                        }
                      >
                        <option value="">Planned (default)</option>
                        {(
                          [
                            'planned',
                            'in_progress',
                            'completed',
                            'on_hold',
                            'dropped',
                            'repeating',
                          ] as const
                        ).map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </Select>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Card
              title="Warnings"
              icon="warning"
              action={
                <Badge tone={preview.warnings.length ? 'warning' : 'success'}>
                  {preview.warnings.length}
                </Badge>
              }
            >
              {preview.warnings.length === 0 ? (
                <p className="card-empty">All clear. Nothing needs your attention.</p>
              ) : (
                <ul className="warnlist">
                  {preview.warnings.map((w, i) => (
                    <li key={i}>
                      <Badge tone="warning">{w.code.replace(/_/g, ' ').toLowerCase()}</Badge>
                      <span>
                        <strong>{w.sheet}</strong>
                        {w.row ? ` · row ${w.row}` : ''}
                        {w.title ? ` · ${w.title}` : ''}
                        <span className="warn-msg">{w.message}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <div className="wizard-nav">
              <Button variant="ghost" icon="chevron-left" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                variant="primary"
                iconRight="chevron-right"
                disabled={busy}
                onClick={() => setStep(3)}
              >
                Next: import
              </Button>
            </div>
          </>
        )}

        {step === 3 && preview && (
          <Card title="Ready to import" icon="import" className="ready-card">
            <p>
              <strong>{importable}</strong> titles will be written ({preview.counts.create} new,{' '}
              {preview.counts.update} updated). A snapshot is taken first so you can undo.
            </p>
            <div className="wizard-nav">
              <Button variant="ghost" icon="chevron-left" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button variant="primary" size="lg" disabled={busy} onClick={() => void commit()}>
                {busy ? 'Importing…' : `Import ${importable} titles`}
              </Button>
            </div>
          </Card>
        )}

        {step === 4 && report && (
          <Card className="report-card">
            <div className="report-hero">
              <span className="report-icon" aria-hidden="true">
                <Icon name="check" size={28} strokeWidth={3} />
              </span>
              <h2>Import complete</h2>
            </div>
            <div className="import-stats">
              <div className="import-stat tone-success">
                <strong>{report.counts.created}</strong> created
              </div>
              <div className="import-stat tone-info">
                <strong>{report.counts.updated}</strong> updated
              </div>
              <div className="import-stat">
                <strong>{report.counts.unchanged}</strong> unchanged
              </div>
              <div className="import-stat">
                <strong>{report.counts.categoriesCreated}</strong> categories created
              </div>
              <div className="import-stat">
                <strong>{report.warnings.length}</strong> warnings
              </div>
            </div>
            {report.tagSuggestions.length > 0 && (
              <div className="callout row">
                <Icon name="sparkles" size={16} />
                {report.tagSuggestions.length} tags look like typos or duplicates.
                <button type="button" className="text-link" onClick={() => set({ route: 'tags' })}>
                  Review tag cleanup
                </button>
              </div>
            )}
            <div className="wizard-nav">
              <Button icon="undo" variant="ghost" onClick={() => void undo()}>
                Undo import
              </Button>
              <Button icon="import" onClick={reset}>
                Import another
              </Button>
              <div className="spacer" />
              <Button
                variant="primary"
                iconRight="chevron-right"
                onClick={() => set({ route: 'library' })}
              >
                Open library
              </Button>
            </div>
          </Card>
        )}

        {step === 0 && (
          <div className="card-grid two">
            <ExportPanel />
            <Backups />
          </div>
        )}
      </div>
    </div>
  );
}
