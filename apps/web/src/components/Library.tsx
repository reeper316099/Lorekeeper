import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { Entry } from '@lorekeeper/shared';
import { api } from '../lib/api';
import { behindOf, isTyping, timeAgo, useLookup } from '../lib/helpers';
import { invalidateAll, useEntries, useMeta, useProgress, useUpdateEntry } from '../lib/queries';
import { activeFilterCount, useUI, type ColumnKey } from '../lib/store';
import { useQueryClient } from '@tanstack/react-query';
import { ProgressCell, ScoreSelect, StatusSelect, TagChips } from './cells';
import { FilterBar } from './FilterBar';
import {
  Button,
  Checkbox,
  Cover,
  Empty,
  GENERIC_STATUS,
  ErrorState,
  Icon,
  Loading,
  Modal,
  PageHeader,
  Popover,
  Segmented,
  Select,
  SkeletonRows,
} from './ui';

/** Column sizes: `min` is the pixel floor used for the horizontal-scroll width on small screens. */
const COL_DEF: Record<ColumnKey, { label: string; width: string; min: number; sort?: string }> = {
  category: { label: 'Category', width: '130px', min: 130, sort: 'category' },
  status: { label: 'Status', width: '140px', min: 140, sort: 'status' },
  score: { label: 'Score', width: '140px', min: 140, sort: 'score' },
  progress: { label: 'Progress', width: '190px', min: 190 },
  tags: { label: 'Tags', width: 'minmax(130px, 1fr)', min: 130 },
  leftOff: { label: 'Left off', width: 'minmax(130px, 1fr)', min: 130 },
  updated: { label: 'Updated', width: '88px', min: 88, sort: 'updatedAt' },
};
/**
 * When the table is narrower than the chosen columns need, the least-used ones step aside (in this
 * order) instead of squeezing the title. Status and progress always stay: they are what you edit.
 */
const DROP_ORDER: ColumnKey[] = ['leftOff', 'updated', 'tags', 'category', 'score', 'status'];
/** Row padding and column gap mirror screens.css (24/16 normally, 12/8 on phones). */
const needed = (cols: ColumnKey[], titleMin: number, phone: boolean) => {
  const gutter = phone ? 24 : 48;
  const gap = phone ? 8 : 16;
  return (
    gutter +
    28 +
    gap +
    titleMin +
    cols.reduce((n, c) => n + (phone && c === 'progress' ? 150 : COL_DEF[c].min) + gap, 0)
  );
};

function TableView({
  items,
  hasMore,
  loadMore,
}: {
  items: Entry[];
  hasMore: boolean;
  loadMore: () => void;
}) {
  const ui = useUI();
  const { density, selected, toggleSelected, cursor, set, filters, setFilters } = ui;
  const look = useLookup();
  const ref = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(1200);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([r]) => r && setBoxW(r.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const phone = boxW < 600;
  const titleMin = phone ? 150 : 240;
  const columns = useMemo(() => {
    let cols = ui.columns;
    for (const drop of DROP_ORDER) {
      if (needed(cols, titleMin, phone) <= boxW) break;
      cols = cols.filter((c) => c !== drop);
    }
    return cols;
  }, [ui.columns, boxW, titleMin, phone]);
  const statusInline = ui.columns.includes('status') && !columns.includes('status');
  const rowH = density === 'compact' ? 44 : 60;
  const virt = useVirtualizer({
    count: items.length,
    getScrollElement: () => ref.current,
    estimateSize: () => rowH,
    overscan: 12,
  });
  const template = `28px minmax(${titleMin}px, 2fr) ${columns
    .map((c) => (phone && c === 'progress' ? '150px' : COL_DEF[c].width))
    .join(' ')}`;
  // below this the table scrolls sideways rather than overlapping cells
  const minWidth = needed(columns, titleMin, phone);
  const vItems = virt.getVirtualItems();
  const last = vItems[vItems.length - 1];

  useEffect(() => {
    if (last && last.index >= items.length - 25 && hasMore) loadMore();
  }, [last, items.length, hasMore, loadMore]);

  useEffect(() => {
    const idx = items.findIndex((e) => e.id === cursor);
    if (idx >= 0) virt.scrollToIndex(idx, { align: 'auto' });
  }, [cursor, items, virt]);

  const ariaSort = (key?: string): 'ascending' | 'descending' | 'none' | undefined =>
    !key
      ? undefined
      : filters.sort === key
        ? filters.order === 'asc'
          ? 'ascending'
          : 'descending'
        : 'none';
  const allSel = items.length > 0 && items.every((e) => selected.includes(e.id));
  const sortBy = (key?: string) => {
    if (!key) return;
    setFilters(
      filters.sort === key
        ? { order: filters.order === 'asc' ? 'desc' : 'asc' }
        : { sort: key, order: 'asc' },
    );
  };

  return (
    <div
      className="scroller"
      ref={ref}
      role="table"
      aria-label="Library"
      aria-rowcount={items.length}
    >
      <div role="rowgroup" className="thead-group" style={{ minWidth }}>
        <div className="thead" style={{ gridTemplateColumns: template }} role="row">
          <div role="columnheader">
            <Checkbox
              aria-label="Select all"
              checked={allSel}
              onChange={() => set({ selected: allSel ? [] : items.map((e) => e.id) })}
            />
          </div>
          {[
            { key: 'title', label: 'Title', sort: 'title' },
            ...columns.map((c) => ({ key: c, ...COL_DEF[c] })),
          ].map((col) => (
            <div key={col.key} role="columnheader" aria-sort={ariaSort(col.sort)}>
              {col.sort ? (
                <button
                  type="button"
                  className={`th-sort ${filters.sort === col.sort ? 'is-sorted' : ''}`}
                  onClick={() => sortBy(col.sort)}
                >
                  {col.label}
                  <Icon
                    name={
                      filters.sort === col.sort && filters.order === 'desc'
                        ? 'arrow-down'
                        : 'arrow-up'
                    }
                    size={12}
                    className="th-arrow"
                  />
                </button>
              ) : (
                <span className="th-plain">{col.label}</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div role="rowgroup" className="tbody" style={{ height: virt.getTotalSize(), minWidth }}>
        {vItems.map((v) => {
          const e = items[v.index]!;
          const isSel = selected.includes(e.id);
          const color = look.color(e);
          return (
            <div
              key={e.id}
              role="row"
              aria-rowindex={v.index + 1}
              className={`trow ${isSel ? 'sel' : ''} ${cursor === e.id ? 'cursor' : ''}`}
              style={{
                gridTemplateColumns: template,
                height: rowH,
                top: 0,
                transform: `translateY(${v.start}px)`,
              }}
              onClick={() => set({ cursor: e.id })}
            >
              <div role="cell">
                <Checkbox
                  aria-label={`Select ${e.title}`}
                  checked={isSel}
                  onChange={() => toggleSelected(e.id)}
                />
              </div>
              <div className="cell-title" role="cell">
                {density === 'comfortable' && <Cover entry={e} color={color} size={30} />}
                <span className="cell-title-text">
                  <button
                    type="button"
                    className="truncate"
                    onClick={() => set({ drawerId: e.id, cursor: e.id })}
                    title={e.title}
                  >
                    {e.title}
                  </button>
                  {(density === 'comfortable' || statusInline) && (
                    <span className="cell-sub truncate">
                      {statusInline && e.status && (
                        <span
                          className="cell-status"
                          style={{ color: `var(--status-${e.status}-ink)` }}
                        >
                          <span
                            className="cat-dot"
                            style={{ background: `var(--status-${e.status})` }}
                            aria-hidden="true"
                          />
                          {look.statusLabel(e, e.status)}
                        </span>
                      )}
                      {look.catName(e)}
                      {e.mediaType && e.mediaType !== 'unknown' ? ` · ${e.mediaType}` : ''}
                    </span>
                  )}
                </span>
                {e.favorite && <Icon name="star" size={14} filled className="fav-star" />}
              </div>
              {columns.map((c) => (
                <div key={c} role="cell" className="cell">
                  {c === 'category' && (
                    <span className="cat-chip truncate">
                      <span className="cat-dot" style={{ background: color }} />
                      {look.catName(e)}
                    </span>
                  )}
                  {c === 'status' && <StatusSelect entry={e} />}
                  {c === 'score' && <ScoreSelect entry={e} />}
                  {c === 'progress' && <ProgressCell entry={e} />}
                  {c === 'tags' && <TagChips tags={e.tags} />}
                  {c === 'leftOff' && (
                    <span className="cell-muted truncate" title={e.notes.extra1 ?? ''}>
                      {e.notes.extra1 ?? ''}
                    </span>
                  )}
                  {c === 'updated' && <span className="cell-muted">{timeAgo(e.updatedAt)}</span>}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GridView({
  items,
  hasMore,
  loadMore,
}: {
  items: Entry[];
  hasMore: boolean;
  loadMore: () => void;
}) {
  const { selected, toggleSelected, set, cursor } = useUI();
  const look = useLookup();
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([r]) => r && setWidth(r.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  const narrow = width < 560;
  const gap = narrow ? 12 : 16;
  const pad = narrow ? 12 : 24;
  const minCard = narrow ? 150 : 190;
  const cols = Math.max(2, Math.floor((width - pad * 2 + gap) / (minCard + gap)));
  const cardW = (width - pad * 2 - gap * (cols - 1)) / cols;
  // cover keeps a 2:3 book ratio, plus the meta block underneath
  const cardH = Math.round(Math.min(cardW * 1.5, 300) + 128);
  const rows = Math.ceil(items.length / cols);
  const virt = useVirtualizer({
    count: rows,
    getScrollElement: () => ref.current,
    estimateSize: () => cardH + gap,
    overscan: 3,
  });
  useEffect(() => virt.measure(), [cardH, virt]);
  const vItems = virt.getVirtualItems();
  const last = vItems[vItems.length - 1];
  useEffect(() => {
    if (last && last.index >= rows - 3 && hasMore) loadMore();
  }, [last, rows, hasMore, loadMore]);

  return (
    <div className="scroller" ref={ref} style={{ padding: pad }}>
      <div className="grid-body" style={{ height: virt.getTotalSize() }}>
        {vItems.map((v) => (
          <div
            key={v.key}
            className="grid-row"
            style={{
              height: cardH,
              transform: `translateY(${v.start}px)`,
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap,
            }}
          >
            {items.slice(v.index * cols, v.index * cols + cols).map((e) => {
              const color = look.color(e);
              const behind = behindOf(e);
              const isSel = selected.includes(e.id);
              return (
                <article
                  key={e.id}
                  className={`tile ${isSel ? 'sel' : ''} ${cursor === e.id ? 'cursor' : ''}`}
                >
                  <div className="art">
                    <Cover entry={e} color={color} size="fill" />
                    <Checkbox
                      className="chk"
                      aria-label={`Select ${e.title}`}
                      checked={isSel}
                      onChange={() => toggleSelected(e.id)}
                    />
                    <span className="art-badges">
                      {e.favorite && (
                        <span className="art-badge fav" title="Favorite">
                          <Icon name="star" size={12} filled />
                        </span>
                      )}
                      {behind > 0 && (
                        <span className="art-badge warn">
                          <Icon name="clock" size={12} /> {behind} behind
                        </span>
                      )}
                    </span>
                    {e.score ? (
                      <span className="art-score">
                        <Icon name="star" size={11} filled /> {e.score}
                      </span>
                    ) : null}
                  </div>
                  <div className="meta">
                    <button
                      type="button"
                      className="t"
                      onClick={() => set({ drawerId: e.id, cursor: e.id })}
                      title={e.title}
                    >
                      {e.title}
                    </button>
                    <span className="cell-sub truncate">
                      <span className="cat-dot" style={{ background: color }} aria-hidden="true" />
                      {look.catName(e)}
                    </span>
                    <StatusSelect entry={e} />
                    <ProgressCell entry={e} compact />
                  </div>
                </article>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function BulkBar() {
  const { selected, set, toast } = useUI();
  const look = useLookup();
  const qc = useQueryClient();
  const [tag, setTag] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  if (selected.length === 0) return null;
  const run = async (action: string, value?: string, msg?: string) => {
    setBusy(true);
    try {
      const r = await api<{ affected: number }>('POST', '/entries/bulk', {
        ids: selected,
        action,
        value,
      });
      invalidateAll(qc);
      set({ selected: [] });
      toast({ tone: 'success', message: msg ?? `Updated ${r.affected} titles` });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };
  return (
    <>
      <div className="bulkbar" role="toolbar" aria-label="Bulk actions">
        <span className="bulk-count">
          <span className="badge-n">{selected.length}</span> selected
        </span>
        <Select
          className="sm"
          aria-label="Set status"
          value=""
          disabled={busy}
          onChange={(e) => e.target.value && void run('set_status', e.target.value)}
        >
          <option value="">Set status…</option>
          {(
            ['planned', 'in_progress', 'completed', 'on_hold', 'dropped', 'repeating'] as const
          ).map((s) => (
            <option key={s} value={s}>
              {GENERIC_STATUS[s]}
            </option>
          ))}
        </Select>
        <form
          className="bulk-tag"
          onSubmit={(e) => {
            e.preventDefault();
            if (tag.trim()) {
              void run('add_tag', tag.trim());
              setTag('');
            }
          }}
        >
          <input
            className="input sm"
            placeholder="Add tag…"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            aria-label="Add tag to selection"
          />
        </form>
        <Select
          className="sm"
          aria-label="Move to category"
          value=""
          disabled={busy}
          onChange={(e) => e.target.value && void run('move', e.target.value)}
        >
          <option value="">Move to…</option>
          {look.cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.library})
            </option>
          ))}
        </Select>
        <Button variant="danger" size="sm" icon="trash" onClick={() => setConfirming(true)}>
          Delete
        </Button>
        <Button variant="ghost" size="sm" onClick={() => set({ selected: [] })}>
          Clear
        </Button>
      </div>
      {confirming && (
        <Modal
          size="sm"
          title={`Delete ${selected.length} title${selected.length === 1 ? '' : 's'}?`}
          description="A backup of your library is saved first, so this can be restored from Settings → Backups."
          onClose={() => setConfirming(false)}
          footer={
            <>
              <Button onClick={() => setConfirming(false)}>Cancel</Button>
              <Button
                variant="danger"
                className="solid"
                icon="trash"
                loading={busy}
                onClick={() =>
                  void run('delete', undefined, `Deleted ${selected.length} titles (backup saved)`)
                }
              >
                Delete
              </Button>
            </>
          }
        >
          <ul className="confirm-list">
            {selected.slice(0, 5).map((id) => (
              <li key={id} className="truncate">
                {qc
                  .getQueriesData<{ pages: { items: Entry[] }[] }>({ queryKey: ['entries'] })
                  .flatMap(([, d]) => d?.pages.flatMap((p) => p.items) ?? [])
                  .find((x) => x.id === id)?.title ?? 'Untitled'}
              </li>
            ))}
            {selected.length > 5 && <li className="muted">and {selected.length - 5} more</li>}
          </ul>
        </Modal>
      )}
    </>
  );
}

function ColumnChooser() {
  const { columns, set } = useUI();
  return (
    <Popover
      align="right"
      trigger={({ toggle, open }) => (
        <Button size="sm" icon="columns" aria-expanded={open} onClick={toggle} className="col-btn">
          Columns
        </Button>
      )}
    >
      {() => (
        <div>
          <p className="pop-section">Visible columns</p>
          {(Object.keys(COL_DEF) as ColumnKey[]).map((c) => (
            <label key={c} className="pop-item">
              <input
                type="checkbox"
                className="checkbox"
                checked={columns.includes(c)}
                onChange={() =>
                  set({
                    columns: columns.includes(c)
                      ? columns.filter((x) => x !== c)
                      : (Object.keys(COL_DEF) as ColumnKey[]).filter(
                          (k) => k === c || columns.includes(k),
                        ),
                  })
                }
              />
              {COL_DEF[c].label}
            </label>
          ))}
        </div>
      )}
    </Popover>
  );
}

function useHeading(): { title: string; eyebrow?: string } {
  const { filters } = useUI();
  const look = useLookup();
  if (filters.category.length === 1) {
    const c = look.catMap.get(filters.category[0]!);
    if (c) return { title: c.name, eyebrow: c.library === 'reading' ? 'Reading' : 'Watching' };
  }
  if (filters.library === 'reading') return { title: 'Reading' };
  if (filters.library === 'watching') return { title: 'Watching' };
  return { title: 'Library' };
}

export function Library() {
  const { filters, view, set, cursor } = useUI();
  const {
    items,
    total,
    isLoading,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isError,
    error,
    refetch,
  } = useEntries(filters);
  const meta = useMeta().data;
  const update = useUpdateEntry();
  const progress = useProgress();
  const heading = useHeading();
  const loadMore = useMemo(
    () => () => {
      if (!isFetchingNextPage) void fetchNextPage();
    },
    [isFetchingNextPage, fetchNextPage],
  );

  // J/K move, E edit, +/- progress, X select, F favorite
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (isTyping(ev.target) || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (document.querySelector('[role=dialog]')) return;
      const idx = items.findIndex((e) => e.id === cursor);
      const cur = items[idx];
      if (ev.key === 'j' || ev.key === 'ArrowDown') {
        set({ cursor: items[Math.min(items.length - 1, idx + 1)]?.id ?? null });
        ev.preventDefault();
      } else if (ev.key === 'k' || ev.key === 'ArrowUp') {
        set({ cursor: items[Math.max(0, idx - 1)]?.id ?? null });
        ev.preventDefault();
      } else if (ev.key === 'e' && cur) {
        set({ drawerId: cur.id });
        ev.preventDefault();
      } else if ((ev.key === '+' || ev.key === '=') && cur)
        progress.mutate({ id: cur.id, body: { delta: 1 } });
      else if (ev.key === '-' && cur) progress.mutate({ id: cur.id, body: { delta: -1 } });
      else if (ev.key === 'x' && cur) useUI.getState().toggleSelected(cur.id);
      else if (ev.key === 'f' && cur)
        update.mutate({ id: cur.id, patch: { favorite: !cur.favorite } });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [items, cursor, set, progress, update]);

  const empty = !isLoading && !isError && total === 0;
  const hasFilters = activeFilterCount(filters) > 0 || filters.q.trim() !== '';
  const loading = isLoading || (isFetching && !items.length);

  return (
    <div className="page lib">
      <div className="lib-head">
        <PageHeader
          eyebrow={heading.eyebrow}
          title={heading.title}
          description={
            <span aria-live="polite">
              {loading ? 'Loading…' : `${total.toLocaleString()} title${total === 1 ? '' : 's'}`}
              {filters.q.trim() && !loading && (
                <span className="muted"> matching “{filters.q.trim()}”</span>
              )}
            </span>
          }
          actions={
            <>
              {view === 'table' && <ColumnChooser />}
              <Segmented
                label="View"
                size="sm"
                value={view}
                onChange={(v) => set({ view: v })}
                options={[
                  { value: 'table', label: '', icon: 'rows', ariaLabel: 'Table view' },
                  { value: 'grid', label: '', icon: 'grid', ariaLabel: 'Card view' },
                ]}
              />
            </>
          }
        />
        <FilterBar />
      </div>
      {isError && !items.length && (
        <div className="lib-state">
          <ErrorState
            title="Couldn't load your library"
            actions={
              <Button icon="refresh" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          >
            {(error as Error | null)?.message ?? 'The local server did not answer.'}
          </ErrorState>
        </div>
      )}
      {isLoading && (
        <div className="lib-loading">
          <Loading label="Loading library">
            <SkeletonRows rows={10} />
          </Loading>
        </div>
      )}
      {empty && (
        <div className="lib-state">
          {hasFilters ? (
            <Empty
              title="No matches"
              icon="search-empty"
              actions={
                <Button icon="close" onClick={() => useUI.getState().resetFilters()}>
                  Clear filters
                </Button>
              }
            >
              Nothing fits these filters. Try loosening them or a shorter search.
            </Empty>
          ) : (
            <Empty
              title={meta?.entries === 0 ? 'Your library is empty' : 'Nothing here'}
              icon="library"
              actions={
                <>
                  <Button variant="primary" icon="import" onClick={() => set({ route: 'import' })}>
                    Import spreadsheet
                  </Button>
                  <Button icon="plus" onClick={() => set({ quickAdd: true })}>
                    Add title
                  </Button>
                </>
              }
            >
              Import your spreadsheets or add a first title.
            </Empty>
          )}
        </div>
      )}
      {!isLoading &&
        total > 0 &&
        (view === 'table' ? (
          <TableView items={items} hasMore={!!hasNextPage} loadMore={loadMore} />
        ) : (
          <GridView items={items} hasMore={!!hasNextPage} loadMore={loadMore} />
        ))}
      <BulkBar />
    </div>
  );
}
