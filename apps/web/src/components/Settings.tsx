// design-ok-file: user-selectable accent presets are data
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { APP_NAME, type Scales, type Settings } from '@lorekeeper/shared';
import { api, get } from '../lib/api';
import { useMeta, useScales, useSettings, useQueryClientInvalidate } from '../lib/queries';
import { getBridge } from '../lib/bridge';
import { DEFAULT_ACCENT, isLegacyDefaultAccent, useUI } from '../lib/store';
import {
  Badge,
  Button,
  Card,
  Field,
  Icon,
  Input,
  Modal,
  Ornament,
  PageHeader,
  Segmented,
  Select,
  Toggle,
  Skeleton,
  type IconName,
} from './ui';

/** Metals and inks: the accent recolours brass trim, links and highlights, never the wax seal. */
const ACCENTS = [
  { hex: '#d2a24c', name: 'Brass' },
  { hex: '#e0b84a', name: 'Gold leaf' },
  { hex: '#c8793c', name: 'Copper' },
  { hex: '#aeb7c0', name: 'Silver' },
  { hex: '#d0566a', name: 'Madder' },
  { hex: '#3fa592', name: 'Verdigris' },
  { hex: '#5b7fd0', name: 'Indigo' },
  { hex: '#8a6ad0', name: 'Violet ink' },
  { hex: '#9a6b3f', name: 'Sepia' },
  { hex: '#7f9a56', name: 'Moss' },
];
const STATUSES = [
  'planned',
  'in_progress',
  'completed',
  'on_hold',
  'dropped',
  'repeating',
] as const;

/** Appearance lives in the UI store (instant) and is mirrored to settings.json. */
export function useSaveSettings() {
  const refresh = useQueryClientInvalidate();
  const toast = useUI((s) => s.toast);
  const { data } = useSettings();
  return async (patch: Partial<Settings>) => {
    if (!data) return;
    try {
      await api('PUT', '/settings', { ...data, ...patch });
      refresh(['settings']);
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    }
  };
}

/** Pull appearance from settings.json once it loads (so hand edits and other devices win). */
export function useSyncSettings() {
  const { data } = useSettings();
  const set = useUI((s) => s.set);
  useEffect(() => {
    // The server's built-in default accent is still the old ember; treat it as "never chosen".
    if (data)
      set({
        theme: data.theme,
        accent: isLegacyDefaultAccent(data.accent) ? DEFAULT_ACCENT : data.accent,
        density: data.density,
      });
  }, [data, set]);
}

function AniListData() {
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const stats = useQuery({
    queryKey: ['anilist', 'cache'],
    queryFn: () => get<{ files: number; bytes: number }>('/anilist/cache'),
  });
  const mb = ((stats.data?.bytes ?? 0) / 1024 / 1024).toFixed(1);
  const clear = async () => {
    setBusy(true);
    try {
      const r = await api<{ files: number; coversRemoved: number }>('POST', '/anilist/cache/clear');
      void qc.invalidateQueries({ queryKey: ['anilist'] });
      toast({
        tone: 'success',
        message: `Removed ${r.files} cached files and ${r.coversRemoved} unused covers`,
      });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };
  return (
    <Card
      title="AniList data"
      icon="link"
      description="Cached responses and artwork speed things up and work offline. Unmatching a title deletes its cover and cached data automatically."
    >
      <div className="setting-row">
        <span className="setting-value">
          {stats.data ? (
            <>
              <strong>{stats.data.files}</strong> files · <strong>{mb} MB</strong> cached
            </>
          ) : (
            <Skeleton width={160} height={16} />
          )}
        </span>
        <Button icon="trash" onClick={() => setConfirming(true)} disabled={!stats.data?.files}>
          Clear AniList cache
        </Button>
      </div>
      {confirming && (
        <Modal
          size="sm"
          title="Clear the AniList cache?"
          description="Cached responses are deleted. Covers of matched titles are kept."
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button onClick={() => setConfirming(false)}>Cancel</Button>
              <Button
                variant="danger"
                className="solid"
                loading={busy}
                onClick={() => void clear()}
              >
                Clear cache
              </Button>
            </>
          }
        >
          <p className="card-empty">
            {stats.data?.files} files · {mb} MB will be removed.
          </p>
        </Modal>
      )}
    </Card>
  );
}

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: 'set-appearance', label: 'Appearance', icon: 'palette' },
  { id: 'set-fields', label: 'Field labels', icon: 'edit' },
  { id: 'set-labels', label: 'Status & score labels', icon: 'tag' },
  { id: 'set-backups', label: 'Backups', icon: 'backup' },
  { id: 'set-anilist', label: 'AniList data', icon: 'link' },
  { id: 'set-data', label: 'Data folder', icon: 'folder' },
];

export function SettingsPage() {
  const { theme, accent, density, plain, ambient, set } = useUI();
  const save = useSaveSettings();
  const settings = useSettings().data;
  const scales = useScales().data;
  const meta = useMeta().data as
    { dataDir?: string; appVersion?: string; schemaVersion?: number } | undefined;
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const [draft, setDraft] = useState<Scales | null>(null);
  const [savingScales, setSavingScales] = useState(false);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (scales) setDraft(scales);
  }, [scales]);
  const bridge = getBridge();
  const dirty = !!draft && !!scales && JSON.stringify(draft) !== JSON.stringify(scales);

  const appearance = (patch: {
    theme?: typeof theme;
    accent?: string;
    density?: typeof density;
  }) => {
    set(patch);
    void save(patch);
  };
  const saveScales = async () => {
    if (!draft) return;
    setSavingScales(true);
    try {
      await api('PUT', '/scales', draft);
      void qc.invalidateQueries({ queryKey: ['scales'] });
      toast({ tone: 'success', message: 'Labels saved' });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    } finally {
      setSavingScales(false);
    }
  };
  if (!settings)
    return (
      <div className="page-pad">
        <div className="screen narrow" aria-busy="true">
          <Skeleton height={40} width={220} />
          <Skeleton height={220} radius={16} />
          <Skeleton height={160} radius={16} />
        </div>
      </div>
    );

  return (
    <div className="page-pad">
      <div className="screen settings">
        <PageHeader
          title="Settings"
          description="The workshop: appearance, labels, backups and where your data lives. Changes save as you make them."
        />
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings sections">
            {SECTIONS.map((sec) => (
              <a
                key={sec.id}
                href={`#${sec.id}`}
                className="settings-nav-item"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById(sec.id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <Icon name={sec.icon} size={16} />
                {sec.label}
              </a>
            ))}
          </nav>
          <div className="settings-body">
            <section id="set-appearance">
              <Card title="Appearance" icon="palette">
                <div className="setting">
                  <div className="setting-text">
                    <span className="setting-label">Theme</span>
                    <span className="setting-desc">
                      System follows your computer's light/dark setting.
                    </span>
                  </div>
                  <Segmented
                    label="Theme"
                    value={theme}
                    onChange={(t) => appearance({ theme: t })}
                    options={[
                      { value: 'dark', label: 'Dark', icon: 'moon' },
                      { value: 'light', label: 'Light', icon: 'sun' },
                      { value: 'system', label: 'System', icon: 'settings' },
                    ]}
                  />
                </div>
                <div className="setting">
                  <div className="setting-text">
                    <span className="setting-label">Accent</span>
                    <span className="setting-desc">
                      Trim, links and highlights. Pick a metal or an ink.
                    </span>
                  </div>
                  <div className="swatches">
                    {ACCENTS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        className="swatch"
                        aria-label={`Accent ${c.name}`}
                        title={c.name}
                        aria-pressed={accent.toLowerCase() === c.hex}
                        style={{ background: c.hex }}
                        onClick={() => appearance({ accent: c.hex })}
                      />
                    ))}
                    <label
                      className="color-dot custom-accent"
                      style={{ background: accent }}
                      title="Custom colour"
                    >
                      <input
                        type="color"
                        aria-label="Custom accent"
                        value={accent}
                        onChange={(e) => appearance({ accent: e.target.value })}
                      />
                      <Icon name="plus" size={14} />
                    </label>
                  </div>
                </div>
                <div className="setting">
                  <div className="setting-text">
                    <span className="setting-label">Density</span>
                    <span className="setting-desc">
                      Compact fits more rows in the library table.
                    </span>
                  </div>
                  <Segmented
                    label="Density"
                    value={density}
                    onChange={(d) => appearance({ density: d })}
                    options={[
                      { value: 'comfortable', label: 'Comfortable' },
                      { value: 'compact', label: 'Compact' },
                    ]}
                  />
                </div>
                <div className="setting">
                  <Toggle
                    checked={plain}
                    onChange={(v) => set({ plain: v })}
                    label="Plain reading"
                    description="Flat panels: no textures, vignette, ornaments, glow or motion. Same colours and layout."
                  />
                </div>
                <div className="setting">
                  <Toggle
                    checked={ambient && !plain}
                    disabled={plain}
                    onChange={(v) => set({ ambient: v })}
                    label="Ambient light"
                    description="A slow candle flicker in the background. Off in Plain reading and when your system asks for reduced motion."
                  />
                </div>
                <div className="setting">
                  <div className="setting-text">
                    <label className="setting-label" htmlFor="deflib">
                      Default library
                    </label>
                    <span className="setting-desc">
                      What the library shows when you open the app.
                    </span>
                  </div>
                  <Select
                    id="deflib"
                    value={settings.defaultLibrary}
                    onChange={(e) =>
                      void save({ defaultLibrary: e.target.value as Settings['defaultLibrary'] })
                    }
                  >
                    <option value="all">All</option>
                    <option value="reading">Reading</option>
                    <option value="watching">Watching</option>
                  </Select>
                </div>
              </Card>
            </section>

            <section id="set-fields">
              <Card
                title="Field labels"
                icon="edit"
                description="Rename the three note fields. “Extra notes 1” defaults to “Left off” and shows on cards."
              >
                <div className="settings-grid">
                  {(['general', 'extra1', 'extra2'] as const).map((k) => (
                    <Field
                      key={k}
                      label={
                        {
                          general: 'General notes',
                          extra1: 'Extra notes 1',
                          extra2: 'Extra notes 2',
                        }[k]
                      }
                    >
                      {(a) => (
                        <Input
                          {...a}
                          defaultValue={settings.labelOverrides[k] ?? ''}
                          placeholder={
                            { general: 'Notes', extra1: 'Left off', extra2: 'Extra notes' }[k]
                          }
                          onBlur={(e) => {
                            const v = e.target.value.trim();
                            const next = { ...settings.labelOverrides };
                            if (v) next[k] = v;
                            else delete next[k];
                            void save({ labelOverrides: next });
                          }}
                        />
                      )}
                    </Field>
                  ))}
                </div>
              </Card>
            </section>

            <section id="set-labels" className="stack">
              {draft &&
                (['reading', 'watching'] as const).map((lib) => (
                  <Card
                    key={lib}
                    title={`${lib === 'reading' ? 'Reading' : 'Watching'} labels`}
                    icon={lib === 'reading' ? 'book' : 'video'}
                  >
                    <div className="row2 labels-grid">
                      <fieldset className="label-set">
                        <legend className="field-label">Status names</legend>
                        {STATUSES.map((st) => (
                          <div key={st} className="label-input">
                            <span
                              className="cat-dot"
                              style={{ background: `var(--status-${st})` }}
                              aria-hidden="true"
                            />
                            <Input
                              className="sm"
                              aria-label={`${lib} ${st} label`}
                              value={draft[lib].statusLabels[st] ?? ''}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  [lib]: {
                                    ...draft[lib],
                                    statusLabels: {
                                      ...draft[lib].statusLabels,
                                      [st]: e.target.value,
                                    },
                                  },
                                })
                              }
                            />
                          </div>
                        ))}
                      </fieldset>
                      <fieldset className="label-set">
                        <legend className="field-label">Score labels (1 → 10)</legend>
                        {draft[lib].scoreLabels.map((l, i) => (
                          <div key={i} className="label-input">
                            <span className="label-num t-num" aria-hidden="true">
                              {i + 1}
                            </span>
                            <Input
                              className="sm"
                              aria-label={`${lib} score ${i + 1} label`}
                              value={l}
                              onChange={(e) => {
                                const next = [...draft[lib].scoreLabels];
                                next[i] = e.target.value;
                                setDraft({ ...draft, [lib]: { ...draft[lib], scoreLabels: next } });
                              }}
                            />
                          </div>
                        ))}
                      </fieldset>
                    </div>
                  </Card>
                ))}
              {draft && (
                <div className={`save-bar ${dirty ? 'is-dirty' : ''}`}>
                  <span className="save-bar-text">
                    {dirty ? (
                      <>
                        <Icon name="info" size={16} /> Unsaved label changes
                      </>
                    ) : (
                      <>
                        <Icon name="check-circle" size={16} /> Labels are up to date
                      </>
                    )}
                  </span>
                  {dirty && (
                    <Button variant="ghost" onClick={() => scales && setDraft(scales)}>
                      Discard
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    loading={savingScales}
                    disabled={!dirty}
                    onClick={() => void saveScales()}
                  >
                    Save label sets
                  </Button>
                </div>
              )}
            </section>

            <section id="set-backups">
              <Card
                title="Backups"
                icon="backup"
                description="Snapshots are kept in your data folder."
              >
                <div className="settings-grid">
                  <Field label="Keep the last" hint="Older backups are removed automatically.">
                    {(a) => (
                      <Input
                        {...a}
                        type="number"
                        min={1}
                        defaultValue={settings.backup.keep}
                        onBlur={(e) =>
                          void save({
                            backup: {
                              ...settings.backup,
                              keep: Math.max(1, Number(e.target.value) || 20),
                            },
                          })
                        }
                      />
                    )}
                  </Field>
                  <Field label="Back up on launch if older than (hours)">
                    {(a) => (
                      <Input
                        {...a}
                        type="number"
                        min={0}
                        defaultValue={settings.backup.onLaunchHours}
                        onBlur={(e) =>
                          void save({
                            backup: {
                              ...settings.backup,
                              onLaunchHours: Math.max(0, Number(e.target.value) || 6),
                            },
                          })
                        }
                      />
                    )}
                  </Field>
                </div>
              </Card>
            </section>

            <section id="set-anilist">
              <AniListData />
            </section>

            <section id="set-data">
              <Card title="Data folder" icon="folder">
                <code className="data-path">{meta?.dataDir ?? '…'}</code>
                <div className="row">
                  <Button
                    icon="folder-open"
                    disabled={!bridge?.openDataDir}
                    onClick={() => bridge?.openDataDir?.()}
                    title={bridge?.openDataDir ? undefined : 'Available in the desktop app'}
                  >
                    Open data folder
                  </Button>
                  <Button
                    icon="swap"
                    disabled={!bridge}
                    title={bridge ? undefined : 'Available in the desktop app'}
                    onClick={() => setMoving(true)}
                  >
                    Change folder…
                  </Button>
                </div>
                <p className="card-empty">
                  Lorekeeper {meta?.appVersion} · data schema v{meta?.schemaVersion}. Everything
                  stays on this computer.
                </p>
              </Card>
              <Card title="Ex Libris" icon="book" description="About this library">
                <div className="bookplate">
                  <Ornament name="sigil" size={56} className="bookplate-sigil" />
                  <div className="bookplate-text">
                    <p className="bookplate-name">{APP_NAME}</p>
                    <p className="card-empty">
                      Version {meta?.appVersion ?? '…'}. A private tracker for manga, manhwa,
                      manhua, anime and TV. Nothing leaves this computer unless you export it.
                    </p>
                  </div>
                </div>
                <p className="card-empty">
                  Set in Cinzel and EB Garamond (SIL Open Font License); icons from Lucide (ISC).
                  Licence texts are in THIRD-PARTY-LICENSES.md in the project.
                </p>
              </Card>
            </section>
          </div>
        </div>
      </div>
      {moving && bridge && (
        <Modal
          title="Change the data folder"
          description="Choose a folder next. Should your current library come with you?"
          onClose={() => setMoving(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setMoving(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setMoving(false);
                  void bridge.chooseDataDir(false);
                }}
              >
                Start empty
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setMoving(false);
                  void bridge.chooseDataDir(true);
                }}
              >
                Copy my data
              </Button>
            </>
          }
        >
          <p className="card-empty">
            <Badge tone="info" icon="info">
              Safe either way
            </Badge>{' '}
            “Start empty” leaves your current data where it is, so you can switch back later.
          </p>
        </Modal>
      )}
    </div>
  );
}
