import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { timeAgo, useLookup } from '../lib/helpers';
import { invalidateAll, useProgress } from '../lib/queries';
import { useOverview, type Brief } from '../lib/stats';
import { useUI } from '../lib/store';
import { Donut, HBars, Heatmap, Sparkline, VBars } from './charts';
import { QueryError } from './ErrorBoundary';
import {
  Badge,
  Button,
  Card,
  Cover,
  Empty,
  GENERIC_STATUS,
  Icon,
  Loading,
  Ornament,
  ProgressBar,
  Segmented,
  Skeleton,
  StatCard,
  statusColor,
} from './ui';

type Lib = 'all' | 'reading' | 'watching';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Late-night reading';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function ShelfCard({ b, index }: { b: Brief; index: number }) {
  const look = useLookup();
  const progress = useProgress();
  const { set } = useUI();
  const color = look.color(b);
  const total = b.totalUnits;
  const cur = b.current.number;
  return (
    <article className="shelf-card enter" style={{ '--i': index } as React.CSSProperties}>
      <button
        type="button"
        className="shelf-cover"
        onClick={() => set({ drawerId: b.id })}
        tabIndex={-1}
        aria-hidden="true"
      >
        <Cover entry={b} color={color} size={52} radius={8} />
      </button>
      <div className="shelf-body">
        <button
          type="button"
          className="linklike shelf-title"
          onClick={() => set({ drawerId: b.id })}
          title={b.title}
        >
          {b.title}
        </button>
        <span className="shelf-meta">
          <span className="cat-dot" style={{ background: color }} aria-hidden="true" />
          {look.catName(b)}
          {(b.behindBy ?? 0) > 0 && (
            <Badge tone="warning" icon="clock">
              {b.behindBy} behind
            </Badge>
          )}
        </span>
        <div className="shelf-progress">
          <button
            type="button"
            className="step"
            aria-label={`Decrease progress for ${b.title}`}
            onClick={() => progress.mutate({ id: b.id, body: { delta: -1 } })}
          >
            <Icon name="minus" size={12} />
          </button>
          <span className="shelf-count t-num">
            <strong>{b.current.raw ?? '—'}</strong>
            <span className="muted"> / {total ?? '?'}</span>
          </span>
          <button
            type="button"
            className="step plus"
            aria-label={`Add one to ${b.title}`}
            onClick={() => progress.mutate({ id: b.id, body: { delta: 1 } })}
          >
            <Icon name="plus" size={12} />
          </button>
        </div>
        {cur !== null && total ? (
          <ProgressBar value={cur} max={total} size="sm" label={`${b.title} progress`} />
        ) : null}
        {b.leftOff && (
          <p className="shelf-leftoff truncate" title={b.leftOff}>
            <Icon name="bookmark" size={12} /> {b.leftOff}
          </p>
        )}
      </div>
    </article>
  );
}

function MiniList({
  items,
  empty,
  right,
}: {
  items: Brief[];
  empty: string;
  right: (b: Brief) => React.ReactNode;
}) {
  const { set } = useUI();
  const look = useLookup();
  if (!items.length) return <p className="card-empty">{empty}</p>;
  return (
    <ul className="list">
      {items.map((b) => (
        <li key={b.id}>
          <Cover entry={b} color={look.color(b)} size={22} radius={4} />
          <button
            type="button"
            className="linklike truncate"
            onClick={() => set({ drawerId: b.id })}
          >
            {b.title}
          </button>
          <span className="list-right">{right(b)}</span>
        </li>
      ))}
    </ul>
  );
}

function Welcome() {
  const { set, toast } = useUI();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const startBlank = async () => {
    setBusy(true);
    const starters: [string, string][] = [
      ['reading', 'Romance'],
      ['reading', 'Action'],
      ['reading', 'Fantasy'],
      ['reading', 'Misc.'],
      ['watching', 'Anime'],
      ['watching', 'TV Shows'],
      ['watching', 'Misc.'],
    ];
    try {
      for (const [library, name] of starters) await api('POST', '/categories', { library, name });
      invalidateAll(qc);
      toast({ tone: 'success', message: 'Starter categories created. Add your first title!' });
      set({ route: 'library', quickAdd: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="page-pad">
      <section className="welcome">
        <Empty
          title="Welcome to your lorekeeper"
          icon="sparkles"
          actions={
            <>
              <Button
                variant="primary"
                size="lg"
                icon="import"
                onClick={() => set({ route: 'import' })}
              >
                Import my spreadsheets
              </Button>
              <Button size="lg" loading={busy} onClick={() => void startBlank()}>
                Start blank
              </Button>
            </>
          }
        >
          Every book, manga, show and anime you follow, in one calm place. Bring in your existing
          trackers, or start with a clean slate.
        </Empty>
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="page-pad">
      <Loading label="Loading dashboard">
        <div className="dash">
          <Skeleton height={200} radius={24} />
          <div className="card-grid">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} height={220} radius={16} />
            ))}
          </div>
        </div>
      </Loading>
    </div>
  );
}

export function Dashboard() {
  const [lib, setLib] = useState<Lib>('all');
  const { data: o, isLoading, isError, error, refetch } = useOverview(lib);
  const { set, setFilters, resetFilters } = useUI();
  const look = useLookup();
  const [focusTag, setFocusTag] = useState('');

  const spark = useMemo(() => {
    const out: number[] = [];
    for (let i = 29; i >= 0; i--)
      out.push(o?.heatmap[new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10)] ?? 0);
    return out;
  }, [o]);

  if (isError && !o)
    return <QueryError what="the dashboard" error={error} onRetry={() => void refetch()} />;
  if (isLoading || !o) return <DashboardSkeleton />;
  if (o.totals.entries === 0 && look.cats.length === 0) return <Welcome />;

  const openLibrary = (patch: Parameters<typeof setFilters>[0]) => {
    resetFilters();
    setFilters(patch);
    set({ route: 'library' });
  };
  const tag = focusTag || o.topTags[0]?.name || '';
  const withTag = o.tagCooccurrence
    .filter((p) => p.a === tag || p.b === tag)
    .map((p) => ({ label: p.a === tag ? p.b : p.a, value: p.count }))
    .slice(0, 8);
  const statusSlices = Object.entries(o.byStatus).map(([k, v]) => ({
    label: k === 'none' ? 'No status' : (GENERIC_STATUS[k as keyof typeof GENERIC_STATUS] ?? k),
    value: v,
    color: statusColor(k),
  }));
  const inProgress = o.byStatus.in_progress ?? 0;
  const completedPct = o.totals.entries
    ? Math.round((o.totals.completed / o.totals.entries) * 100)
    : 0;
  const updates30 = spark.reduce((a, b) => a + b, 0);

  return (
    <div className="page-pad">
      <div className="dash">
        <section className="dash-hero" aria-labelledby="dash-title">
          <Ornament name="astrolabe" size={320} className="dash-astrolabe" />
          <div className="dash-hero-top">
            <div className="dash-hero-text">
              <p className="t-caption page-eyebrow">{greeting()}</p>
              <h1 id="dash-title" className="t-display">
                Dashboard
              </h1>
              <p className="dash-summary">
                <strong>{inProgress}</strong> in progress
                {o.totals.behind > 0 && (
                  <>
                    {' · '}
                    <strong>{o.totals.behind}</strong> behind the recap
                  </>
                )}
                {' · '}
                <strong>{updates30}</strong> updates this month
              </p>
            </div>
            <Segmented
              label="Library"
              value={lib}
              onChange={setLib}
              options={[
                { value: 'all', label: 'All' },
                { value: 'reading', label: 'Reading', icon: 'book' },
                { value: 'watching', label: 'Watching', icon: 'video' },
              ]}
            />
          </div>
          <div className="stats">
            <StatCard
              label="Total titles"
              value={o.totals.entries}
              icon="library"
              tone="primary"
              hint={`${o.totals.reading} reading · ${o.totals.watching} watching`}
            >
              <span className="stat-spark">
                <Sparkline values={spark} width={96} height={30} />
              </span>
            </StatCard>
            <StatCard
              label="Completed"
              value={o.totals.completed}
              icon="check-circle"
              tone="success"
              hint={`${completedPct}% of library`}
            >
              <ProgressBar
                value={completedPct}
                max={100}
                size="sm"
                tone="success"
                label="Share completed"
              />
            </StatCard>
            <StatCard
              label="Average score"
              value={o.totals.avgScore ? o.totals.avgScore.toFixed(1) : '—'}
              icon="star"
              tone="violet"
              hint="out of 10"
            />
            <StatCard
              label="Behind the recap"
              value={o.totals.behind}
              icon="clock"
              tone={o.totals.behind ? 'warning' : 'neutral'}
              hint={
                <span className="row">
                  View them <Icon name="chevron-right" size={14} />
                </span>
              }
              onClick={() => openLibrary({ behind: true })}
            />
          </div>
        </section>
        <Ornament name="divider" size={14} className="dash-divider" />

        <Card
          title="Continue"
          icon="flame"
          description="Volumes open on your desk. Pick up where you left off."
          className="continue"
          action={
            <Button
              variant="ghost"
              size="sm"
              iconRight="chevron-right"
              onClick={() =>
                openLibrary({ status: ['in_progress'], sort: 'updatedAt', order: 'desc' })
              }
            >
              See all
            </Button>
          }
        >
          {o.inProgress.length ? (
            <div className="shelf">
              {o.inProgress.slice(0, 12).map((b, i) => (
                <ShelfCard key={b.id} b={b} index={i} />
              ))}
            </div>
          ) : (
            <Empty compact icon="flame" title="Nothing in progress">
              Open something from your backlog and it will wait here for you.
            </Empty>
          )}
        </Card>

        <div className="card-grid">
          <Card title="Status" icon="activity">
            <Donut slices={statusSlices} />
          </Card>
          <Card title="Score distribution" icon="star">
            <VBars
              label="Score distribution"
              data={o.scoreDistribution.map((d) => ({ label: String(d.score), value: d.count }))}
            />
          </Card>
          <Card title="Activity" icon="clock">
            <Heatmap data={o.heatmap} />
          </Card>
          <Card title="Titles per category" icon="folder">
            <HBars
              data={o.byCategory
                .filter((c) => c.count > 0)
                .sort((a, b) => b.count - a.count)
                .map((c) => ({ label: c.name, value: c.count, color: c.color }))}
              onPick={(name) => {
                const c = o.byCategory.find((x) => x.name === name);
                if (c) openLibrary({ category: [c.id] });
              }}
            />
          </Card>
          <Card title="Top tags" icon="tag">
            <HBars
              data={o.topTags.slice(0, 10).map((t) => ({ label: t.name, value: t.count }))}
              onPick={(name) => openLibrary({ tags: [name] })}
            />
          </Card>
          <Card
            title="Goes with…"
            icon="link"
            action={
              <select
                className="select inline"
                aria-label="Tag"
                value={tag}
                onChange={(e) => setFocusTag(e.target.value)}
              >
                {o.topTags.map((t) => (
                  <option key={t.name}>{t.name}</option>
                ))}
              </select>
            }
          >
            {withTag.length ? (
              <HBars data={withTag} />
            ) : (
              <p className="card-empty">Not enough tagged titles yet.</p>
            )}
          </Card>
        </div>

        <div className="card-grid lists">
          <Card title="Recently updated" icon="clock">
            <MiniList
              items={o.recentlyUpdated}
              empty="Nothing yet"
              right={(b) => timeAgo(b.updatedAt)}
            />
          </Card>
          <Card title="Highest rated" icon="star">
            <MiniList
              items={o.highestRated}
              empty="Score some titles"
              right={(b) => (
                <span className="score-pill">
                  <Icon name="star" size={12} filled /> {b.score}
                </span>
              )}
            />
          </Card>
          <Card title="Backlog" icon="inbox" action={<Badge>{o.backlog}</Badge>}>
            <MiniList items={o.backlogList} empty="Backlog is clear" right={() => ''} />
          </Card>
          <Card title="Needs a decision" icon="warning" description="On hold: continue or drop?">
            <MiniList
              items={o.needsDecision.slice(0, 10)}
              empty="Nothing on hold"
              right={(b) => timeAgo(b.updatedAt)}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
