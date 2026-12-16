import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Entry } from '@lorekeeper/shared';
import { api, ApiError, remoteImageUrl } from '../lib/api';
import { useLookup } from '../lib/helpers';
import {
  useAniQueue,
  useAniStatus,
  type Candidate,
  type Job,
  type QueueItem,
} from '../lib/anilist';
import { invalidateAll, useCategories } from '../lib/queries';
import { useUI } from '../lib/store';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Cover,
  Empty,
  Field,
  Icon,
  Input,
  PageHeader,
  ProgressBar,
  Select,
  Skeleton,
  Tabs,
} from './ui';

const refreshAni = (qc: ReturnType<typeof useQueryClient>) => {
  void qc.invalidateQueries({ queryKey: ['anilist'] });
  invalidateAll(qc);
};

function CandidateCard({
  c,
  onConfirm,
  busy,
}: {
  c: Candidate;
  onConfirm: (c: Candidate) => void;
  busy: boolean;
}) {
  const pct = Math.round(c.confidence * 100);
  const units =
    c.type === 'MANGA'
      ? c.chapters
        ? `${c.chapters} ch`
        : null
      : c.episodes
        ? `${c.episodes} ep`
        : null;
  return (
    <article className="cand">
      <div className="cand-art">
        {c.cover ? (
          <img
            src={remoteImageUrl(c.cover)}
            alt=""
            loading="lazy"
            onError={(ev) => ((ev.target as HTMLImageElement).style.display = 'none')}
          />
        ) : (
          <Icon name="book" size={22} />
        )}
      </div>
      <div className="cand-body">
        <a
          href={c.siteUrl ?? '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="cand-title"
          title={c.titles.join(' · ')}
        >
          {c.title}
        </a>
        <span className="cand-meta">
          {[c.year, c.format?.replace('_', ' '), c.country, units].filter(Boolean).join(' · ')}
        </span>
        <ProgressBar
          value={pct}
          max={100}
          size="sm"
          tone={pct >= 85 ? 'success' : pct >= 60 ? 'warning' : 'primary'}
          label={`${pct}% match`}
        />
        <Button size="sm" variant="primary" disabled={busy} onClick={() => onConfirm(c)}>
          Match · {pct}%
        </Button>
      </div>
    </article>
  );
}

/** Candidates + search-again + paste-a-link, shared by the review queue and the entry drawer. */
export function MatchPicker({
  entry,
  initial,
  onDone,
}: {
  entry: Entry;
  initial?: Candidate[];
  onDone?: () => void;
}) {
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const [cands, setCands] = useState<Candidate[] | null>(initial ?? null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [ref, setRef] = useState('');
  const fail = (e: unknown) =>
    toast({
      tone: 'error',
      message:
        e instanceof ApiError && e.code === 'OFFLINE'
          ? 'AniList is offline. Check your connection.'
          : (e as Error).message,
    });
  const run = async (fn: () => Promise<unknown>, msg?: string) => {
    setBusy(true);
    try {
      await fn();
      refreshAni(qc);
      if (msg) toast({ tone: 'success', message: msg });
      onDone?.();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const search = async (query?: string) => {
    setBusy(true);
    try {
      setCands(
        await api<Candidate[]>(
          'GET',
          `/anilist/search?entryId=${entry.id}${query ? `&q=${encodeURIComponent(query)}` : ''}`,
        ),
      );
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="match-picker">
      {cands === null ? (
        <Button icon="search" loading={busy} onClick={() => void search()}>
          {busy ? 'Searching…' : 'Find matches on AniList'}
        </Button>
      ) : cands.length === 0 ? (
        <p className="card-empty">No candidates found. Try another search or paste a link.</p>
      ) : (
        <div className="cands">
          {cands.map((c) => (
            <CandidateCard
              key={c.id}
              c={c}
              busy={busy}
              onConfirm={(x) =>
                void run(
                  () => api('POST', `/anilist/match/${entry.id}/confirm`, { mediaId: x.id }),
                  `Matched “${entry.title}”`,
                )
              }
            />
          ))}
        </div>
      )}
      <div className="match-forms">
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) void search(q.trim());
          }}
        >
          <Input
            className="sm"
            placeholder="Search another title…"
            aria-label="Search AniList"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Button type="submit" size="sm" icon="search" disabled={busy || !q.trim()}>
            Search
          </Button>
        </form>
        <form
          className="inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (ref.trim())
              void run(
                () => api('POST', `/anilist/match/${entry.id}/set`, { ref: ref.trim() }),
                'Linked',
              );
          }}
        >
          <Input
            className="sm"
            placeholder="…or paste an AniList URL or ID"
            aria-label="AniList URL or ID"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
          />
          <Button type="submit" size="sm" icon="link" disabled={busy || !ref.trim()}>
            Link
          </Button>
        </form>
      </div>
    </div>
  );
}

/** The AniList section of the entry drawer. */
export function AniListPanel({ entry }: { entry: Entry }) {
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const [more, setMore] = useState(false);
  const x = entry.external;
  const act = async (path: string, msg: string) => {
    try {
      await api('POST', path);
      refreshAni(qc);
      toast({ tone: 'success', message: msg });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    }
  };
  if (!x.anilistId) {
    return (
      <section className="d-section">
        <header className="d-section-head">
          <h3>
            <Icon name="link" size={15} /> AniList
          </h3>
        </header>
        <MatchPicker entry={entry} />
      </section>
    );
  }
  const link =
    entry.links.find((l) => l.kind === 'anilist')?.url ??
    `https://anilist.co/${entry.library === 'reading' ? 'manga' : 'anime'}/${x.anilistId}`;
  const desc = x.description ?? '';
  return (
    <section className="d-section">
      <header className="d-section-head">
        <h3>
          <Icon name="link" size={15} /> AniList
        </h3>
        <a href={link} target="_blank" rel="noopener noreferrer" className="text-link ext-link">
          Open on AniList <Icon name="external" size={13} />
        </a>
      </header>
      <div className="ani-meta">
        <Badge tone="success" icon="check">
          Matched
          {x.matchConfidence && x.matchConfidence < 1
            ? ` · ${Math.round(x.matchConfidence * 100)}%`
            : ''}
        </Badge>
        {[
          x.format?.replace('_', ' '),
          x.year,
          x.averageScore ? `★ ${x.averageScore}` : null,
          x.apiStatus?.toLowerCase().replace('_', ' '),
        ]
          .filter(Boolean)
          .map((t) => (
            <Badge key={String(t)}>{t}</Badge>
          ))}
      </div>
      {desc && (
        <div className="ani-desc">
          <p className={more ? '' : 'clamp-4'}>{desc}</p>
          {desc.length > 220 && (
            <button type="button" className="text-link" onClick={() => setMore(!more)}>
              {more ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>
      )}
      {entry.altTitles.length > 0 && (
        <div className="ani-alt">
          {entry.altTitles.slice(0, 6).map((t) => (
            <span key={t} className="chip tag">
              {t}
            </span>
          ))}
        </div>
      )}
      <div className="row">
        <Button
          size="sm"
          icon="tag"
          onClick={() =>
            void act(`/anilist/entries/${entry.id}/suggested-tags`, 'Added suggested tags')
          }
        >
          Add suggested tags
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => void act(`/anilist/entries/${entry.id}/unmatch`, 'Match removed')}
        >
          Unmatch
        </Button>
      </div>
    </section>
  );
}

function JobBar({ job, onCancel }: { job: Job; onCancel: () => void }) {
  const pct = job.total ? Math.round((job.done / job.total) * 100) : 0;
  return (
    <Card
      title={job.kind === 'match' ? 'Matching titles…' : 'Importing…'}
      icon="loader"
      className="job-card"
      action={
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      }
    >
      <div role="status" aria-live="polite" className="job-body">
        <ProgressBar value={job.done} max={job.total || 1} label="Job progress" />
        <span className="job-text truncate">
          <strong className="t-num">
            {job.done} / {job.total}
          </strong>{' '}
          · {pct}%{job.message ? ` · ${job.message}` : ''}
        </span>
      </div>
    </Card>
  );
}

function QueueRow({ item }: { item: QueueItem }) {
  const qc = useQueryClient();
  const look = useLookup();
  const { set } = useUI();
  const e = item.entry;
  const act = async (path: string) => {
    await api('POST', path);
    refreshAni(qc);
  };
  return (
    <li className="qrow">
      <div className="qmine">
        <Cover entry={e} color={look.color(e)} size={44} radius={8} />
        <div className="qmine-text">
          <button
            type="button"
            className="linklike truncate"
            onClick={() => set({ drawerId: e.id })}
          >
            {e.title}
          </button>
          <span className="cell-sub">
            {look.catName(e)}
            {e.mediaType !== 'unknown' ? ` · ${e.mediaType}` : ''}
          </span>
          {item.reason && <span className="q-reason">{item.reason}</span>}
        </div>
        <div className="mgr-actions">
          {item.status === 'pending' && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void act(`/anilist/match/${e.id}/reject`)}
            >
              None of these
            </Button>
          )}
          {item.status !== 'never' && item.status !== 'unlinkable' && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void act(`/anilist/match/${e.id}/never`)}
            >
              Never match
            </Button>
          )}
          {(item.status === 'rejected' || item.status === 'never') && (
            <Button
              size="sm"
              icon="refresh"
              onClick={() => void act(`/anilist/match/${e.id}/retry`)}
            >
              Search again
            </Button>
          )}
        </div>
      </div>
      {(item.status === 'pending' || item.status === 'rejected') && (
        <MatchPicker entry={e} initial={item.status === 'pending' ? item.candidates : undefined} />
      )}
    </li>
  );
}

function QueueTab() {
  const [status, setStatus] = useState<QueueItem['status']>('pending');
  const { data: st } = useAniStatus();
  const q = useAniQueue(status);
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const job = st?.matchJob;
  const start = async () => {
    try {
      await api('POST', '/anilist/match/run', {});
      refreshAni(qc);
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    }
  };
  // Refresh the queue when a run finishes.
  useEffect(() => {
    if (!job) refreshAni(qc);
  }, [job, qc]);
  const labels: Record<QueueItem['status'], string> = {
    pending: 'To review',
    confirmed: 'Matched',
    rejected: 'No match',
    never: 'Never',
    unlinkable: 'Not on AniList',
  };
  const pct = st && st.total ? Math.round((st.matched / st.total) * 100) : 0;
  return (
    <div className="stack">
      <Card className="ani-hero">
        <div className="ani-hero-row">
          <div className="ani-hero-text">
            <span className="ani-hero-count">
              {st ? (
                <>
                  <strong className="t-num">{st.matched}</strong> of{' '}
                  <span className="t-num">{st.total}</span> titles linked
                </>
              ) : (
                <Skeleton width={180} height={22} />
              )}
            </span>
            <span className="setting-desc">
              Clear matches (≥ {st ? Math.round(st.autoConfirmThreshold * 100) : 92}%) link
              automatically; the rest wait here for you. Up to {st?.requestsPerMinute ?? 30}{' '}
              requests a minute.
            </span>
          </div>
          {st?.offline && (
            <Badge tone="warning" icon="offline">
              AniList unreachable
            </Badge>
          )}
          <Button variant="primary" icon="bolt" disabled={!!job} onClick={() => void start()}>
            Match my library
          </Button>
        </div>
        {st && <ProgressBar value={pct} max={100} tone="success" label="Share of titles linked" />}
      </Card>
      {job && (
        <JobBar
          job={job}
          onCancel={() =>
            void api('POST', `/anilist/jobs/${job.id}/cancel`).then(() => refreshAni(qc))
          }
        />
      )}
      <Tabs
        label="Queue"
        value={status}
        onChange={setStatus}
        tabs={(Object.keys(labels) as QueueItem['status'][]).map((k) => ({
          value: k,
          label: labels[k],
          count: st?.queue[k],
        }))}
      />
      {q.isLoading ? (
        <div className="stack sm">
          <Skeleton height={96} radius={12} />
          <Skeleton height={96} radius={12} />
        </div>
      ) : q.data?.length ? (
        <ul className="qlist">
          {q.data.map((it) => (
            <QueueRow key={it.entry.id} item={it} />
          ))}
        </ul>
      ) : (
        <Empty
          compact
          icon={status === 'pending' ? 'check-circle' : 'inbox'}
          title={status === 'pending' ? 'Nothing to review' : 'Nothing here'}
        >
          {status === 'pending' ? 'Run matching to find candidates for unlinked titles.' : null}
        </Empty>
      )}
    </div>
  );
}

function ImportTab() {
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const cats = useCategories().data ?? [];
  const { data: st } = useAniStatus();
  const [username, setUsername] = useState('');
  const [anime, setAnime] = useState(true);
  const [manga, setManga] = useState(true);
  const [animeCat, setAnimeCat] = useState('');
  const [mangaCat, setMangaCat] = useState('');
  const [strategy, setStrategy] = useState('fill');
  const [preview, setPreview] = useState<{
    previewId: string;
    counts: { fetched: number; create: number; update: number; unchanged: number; skipped: number };
    sample: {
      title: string;
      status: string;
      score: number | null;
      progress: string | null;
      library: string;
    }[];
    warnings: string[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [result, setResult] = useState<Job | null>(null);
  const job = st?.importJob ?? null;
  const readingCats = cats.filter((c) => c.library === 'reading');
  const watchingCats = cats.filter((c) => c.library === 'watching');
  useEffect(() => {
    if (!animeCat && watchingCats[0])
      setAnimeCat((watchingCats.find((c) => c.name === 'Anime') ?? watchingCats[0]).id);
  }, [watchingCats, animeCat]);
  useEffect(() => {
    if (!mangaCat && readingCats[0]) setMangaCat(readingCats[0].id);
  }, [readingCats, mangaCat]);

  // When the running job disappears from status, fetch its final state.
  useEffect(() => {
    if (jobId && !job)
      void api<Job>('GET', `/anilist/jobs/${jobId}`).then((j) => {
        if (j.state !== 'running') {
          setResult(j);
          setJobId(null);
          refreshAni(qc);
        }
      });
  }, [job, jobId, qc]);
  useEffect(() => {
    if (job) setJobId(job.id);
  }, [job]);

  const body = () => ({
    username: username.trim(),
    types: [...(anime ? ['ANIME'] : []), ...(manga ? ['MANGA'] : [])],
    strategy,
    animeCategoryId: animeCat,
    mangaCategoryId: mangaCat,
  });
  const doPreview = async () => {
    setBusy(true);
    setResult(null);
    try {
      setPreview(await api('POST', '/anilist/import/preview', body()));
    } catch (e) {
      toast({
        tone: 'error',
        message:
          e instanceof ApiError && e.code === 'OFFLINE'
            ? 'AniList is offline. Check your connection.'
            : (e as Error).message,
      });
      setPreview(null);
    } finally {
      setBusy(false);
    }
  };
  const commit = async () => {
    if (!preview) return;
    try {
      const j = await api<Job>('POST', '/anilist/import/commit', { previewId: preview.previewId });
      setJobId(j.id);
      setPreview(null);
      refreshAni(qc);
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    }
  };
  const undo = async (token: string) => {
    await api('POST', `/import/undo/${token}`);
    setResult(null);
    refreshAni(qc);
    toast({ message: 'Import undone' });
  };

  return (
    <div className="stack ani-import">
      <Card
        title="Import a public AniList account"
        icon="import"
        description="No login needed. Lists marked private on AniList cannot be read."
      >
        <div className="row2">
          <Field label="AniList username">
            {(a) => (
              <Input
                {...a}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                autoComplete="off"
              />
            )}
          </Field>
          <Field label="If a title already exists">
            {(a) => (
              <Select {...a} value={strategy} onChange={(e) => setStrategy(e.target.value)}>
                <option value="fill">Fill empty fields only</option>
                <option value="skip">Skip it</option>
                <option value="overwrite">Overwrite with AniList values</option>
                <option value="keep_both">Keep both</option>
              </Select>
            )}
          </Field>
        </div>
        <div className="row2">
          <div className="type-pick">
            <Checkbox label="Anime" checked={anime} onChange={(e) => setAnime(e.target.checked)} />
            <Select
              aria-label="Anime category"
              disabled={!anime}
              value={animeCat}
              onChange={(e) => setAnimeCat(e.target.value)}
            >
              {watchingCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="type-pick">
            <Checkbox label="Manga" checked={manga} onChange={(e) => setManga(e.target.checked)} />
            <Select
              aria-label="Manga category"
              disabled={!manga}
              value={mangaCat}
              onChange={(e) => setMangaCat(e.target.value)}
            >
              {readingCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Button
            variant="primary"
            icon="search"
            loading={busy}
            disabled={!username.trim() || (!anime && !manga)}
            onClick={() => void doPreview()}
          >
            {busy ? 'Fetching…' : 'Preview import'}
          </Button>
        </div>
      </Card>

      {preview && (
        <Card title="Preview" icon="activity">
          <div className="import-stats">
            <div className="import-stat">
              <strong>{preview.counts.fetched}</strong> on AniList
            </div>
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
          {preview.sample.length > 0 && (
            <ul className="list">
              {preview.sample.map((x, i) => (
                <li key={i}>
                  <span className="truncate">{x.title}</span>
                  <span className="list-right">
                    {x.status?.replace('_', ' ')}
                    {x.score ? ` · ★${x.score}` : ''}
                    {x.progress ? ` · ${x.progress}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {preview.warnings.map((w) => (
            <div key={w} className="callout">
              {w}
            </div>
          ))}
          <div>
            <Button
              variant="primary"
              disabled={preview.counts.create + preview.counts.update === 0}
              onClick={() => void commit()}
            >
              Import {preview.counts.create + preview.counts.update} titles
            </Button>
          </div>
        </Card>
      )}
      {job && (
        <JobBar
          job={job}
          onCancel={() =>
            void api('POST', `/anilist/jobs/${job.id}/cancel`).then(() => refreshAni(qc))
          }
        />
      )}
      {result && (
        <Card
          title={
            result.state === 'done'
              ? 'Import complete'
              : result.state === 'cancelled'
                ? 'Cancelled'
                : result.state === 'offline'
                  ? 'AniList is offline'
                  : 'Import failed'
          }
          icon={result.state === 'done' ? 'check-circle' : 'warning'}
        >
          <div role="status">
            {result.state === 'done' ? (
              <p>
                {result.result?.created} new, {result.result?.updated} updated,{' '}
                {result.result?.unchanged} unchanged.
              </p>
            ) : (
              <p className="card-empty">{result.message}</p>
            )}
          </div>
          {result.state === 'done' && typeof result.result?.undoToken === 'string' && (
            <div>
              <Button icon="undo" onClick={() => void undo(String(result.result!.undoToken))}>
                Undo import
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

export function AniListPage() {
  const [tab, setTab] = useState<'queue' | 'import'>('queue');
  return (
    <div className="page-pad">
      <div className="screen">
        <PageHeader
          title="AniList"
          description="The far archive: link titles to AniList for covers, descriptions and suggested tags, or import a public list."
        >
          <Tabs
            label="AniList sections"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: 'queue', label: 'Match review' },
              { value: 'import', label: 'Import from account' },
            ]}
          />
        </PageHeader>
        {tab === 'queue' ? <QueueTab /> : <ImportTab />}
      </div>
    </div>
  );
}
