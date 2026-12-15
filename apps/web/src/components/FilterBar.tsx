import { useState } from 'react';
import { api } from '../lib/api';
import { activeFilterCount, defaultFilters, useUI, type Filters } from '../lib/store';
import { useSettings, useTags, useCategories, useQueryClientInvalidate } from '../lib/queries';
import {
  Button,
  Checkbox,
  Chip,
  Field,
  GENERIC_STATUS,
  Icon,
  IconButton,
  Input,
  MultiSelect,
  Popover,
  Segmented,
  Select,
  STATUS_ORDER,
} from './ui';

const SORTS: [string, string][] = [
  ['title', 'Title'],
  ['updatedAt', 'Recently updated'],
  ['createdAt', 'Date added'],
  ['score', 'Score'],
  ['status', 'Status'],
  ['category', 'Category'],
];

const MEDIA_TYPES = [
  'manga',
  'manhwa',
  'manhua',
  'anime',
  'donghua',
  'tv',
  'cartoon',
  'kdrama',
  'documentary',
  'unknown',
];

const FLAGS = [
  ['behind', 'Behind the recap'],
  ['hasNotes', 'Has notes'],
  ['favorite', 'Favorites only'],
] as const;

function SavedViews() {
  const { filters, setFilters, toast } = useUI();
  const settings = useSettings().data;
  const refresh = useQueryClientInvalidate();
  const [name, setName] = useState('');
  const views = settings?.savedViews ?? [];

  const save = async (close: () => void) => {
    if (!settings || !name.trim()) return;
    const query = Object.fromEntries(
      Object.entries(filters).map(([k, v]) => [k, JSON.stringify(v)]),
    );
    await api('PUT', '/settings', {
      ...settings,
      savedViews: [...views, { id: crypto.randomUUID(), name: name.trim(), query }],
    });
    refresh(['settings']);
    setName('');
    close();
    toast({ tone: 'success', message: `Saved view “${name.trim()}”` });
  };
  const remove = async (id: string) => {
    if (!settings) return;
    await api('PUT', '/settings', { ...settings, savedViews: views.filter((v) => v.id !== id) });
    refresh(['settings']);
  };
  const apply = (q: Record<string, string>, close: () => void) => {
    const next: Record<string, unknown> = { ...defaultFilters };
    for (const [k, v] of Object.entries(q)) {
      try {
        next[k] = JSON.parse(v);
      } catch {
        /* a malformed saved value falls back to the default for that key */
      }
    }
    setFilters(next as Partial<Filters>);
    close();
  };

  return (
    <Popover
      trigger={({ toggle, open }) => (
        <button type="button" className="btn sm filter-btn" aria-expanded={open} onClick={toggle}>
          <Icon name="bookmark" size={14} /> Views
        </button>
      )}
    >
      {(close) => (
        <div className="views-pop">
          <p className="pop-section">Saved views</p>
          {views.length === 0 && <p className="pop-empty">No saved views yet</p>}
          {views.map((v) => (
            <div key={v.id} className="view-row">
              <button type="button" className="pop-item" onClick={() => apply(v.query, close)}>
                <Icon name="bookmark" size={14} /> {v.name}
              </button>
              <IconButton
                icon="close"
                size="sm"
                variant="ghost"
                label={`Delete view ${v.name}`}
                onClick={() => void remove(v.id)}
              />
            </div>
          ))}
          <form
            className="view-save"
            onSubmit={(e) => {
              e.preventDefault();
              void save(close);
            }}
          >
            <Input
              aria-label="View name"
              placeholder="Save current filters as…"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Button type="submit" size="sm" variant="primary" disabled={!name.trim()}>
              Save
            </Button>
          </form>
        </div>
      )}
    </Popover>
  );
}

/** Removable chips that echo every active filter, so nothing is hidden inside a closed menu. */
function ActiveFilters() {
  const { filters: f, setFilters } = useUI();
  const cats = useCategories().data ?? [];
  const chips: { key: string; label: string; color?: string; remove: () => void }[] = [];
  for (const s of f.status)
    chips.push({
      key: `s-${s}`,
      label: GENERIC_STATUS[s as keyof typeof GENERIC_STATUS] ?? s,
      color: `var(--status-${s})`,
      remove: () => setFilters({ status: f.status.filter((x) => x !== s) }),
    });
  for (const id of f.category) {
    const c = cats.find((x) => x.id === id);
    chips.push({
      key: `c-${id}`,
      label: c?.name ?? 'Category',
      color: c?.color,
      remove: () => setFilters({ category: f.category.filter((x) => x !== id) }),
    });
  }
  for (const t of f.tags)
    chips.push({
      key: `t-${t}`,
      label: `#${t}`,
      remove: () => setFilters({ tags: f.tags.filter((x) => x !== t) }),
    });
  for (const t of f.excludeTags)
    chips.push({
      key: `x-${t}`,
      label: `not #${t}`,
      remove: () => setFilters({ excludeTags: f.excludeTags.filter((x) => x !== t) }),
    });
  if (f.minScore || f.maxScore)
    chips.push({
      key: 'score',
      label: `Score ${f.minScore || '1'}–${f.maxScore || '10'}`,
      remove: () => setFilters({ minScore: '', maxScore: '' }),
    });
  if (f.source)
    chips.push({
      key: 'src',
      label: `Source: ${f.source}`,
      remove: () => setFilters({ source: '' }),
    });
  if (f.mediaType.length)
    chips.push({
      key: 'mt',
      label: f.mediaType.join(', '),
      remove: () => setFilters({ mediaType: [] }),
    });
  for (const [k, l] of FLAGS)
    if (f[k]) chips.push({ key: k, label: l, remove: () => setFilters({ [k]: false }) });

  if (!chips.length) return null;
  return (
    <ul className="active-filters" aria-label="Active filters">
      {chips.map((c) => (
        <li key={c.key}>
          <Chip color={c.color} onRemove={c.remove} removeLabel={`Remove filter ${c.label}`}>
            {c.label}
          </Chip>
        </li>
      ))}
    </ul>
  );
}

export function FilterBar() {
  const { filters: f, setFilters, resetFilters } = useUI();
  const cats = useCategories().data ?? [];
  const tags = useTags().data ?? [];
  const n = activeFilterCount(f);
  const catOptions = cats
    .filter((c) => f.library === 'all' || c.library === f.library)
    .map((c) => ({
      value: c.id,
      label:
        f.library === 'all' ? `${c.name} · ${c.library === 'reading' ? 'Read' : 'Watch'}` : c.name,
      color: c.color,
      count: c.count,
    }));
  const tagOptions = tags.map((t) => ({ value: t.name, label: t.name, count: t.count }));
  const moreCount =
    (f.minScore ? 1 : 0) +
    (f.maxScore ? 1 : 0) +
    (f.source ? 1 : 0) +
    (f.mediaType.length ? 1 : 0) +
    FLAGS.filter(([k]) => f[k]).length;

  return (
    <div className="filterbar" role="search" aria-label="Library filters">
      <div className="filter-row">
        <Segmented
          label="Library"
          size="sm"
          value={f.library}
          onChange={(l) => setFilters({ library: l, category: [] })}
          options={[
            { value: 'all', label: 'All' },
            { value: 'reading', label: 'Reading' },
            { value: 'watching', label: 'Watching' },
          ]}
        />
        <span className="filter-sep" aria-hidden="true" />
        <MultiSelect
          label="Status"
          icon="activity"
          selected={f.status}
          onChange={(status) => setFilters({ status })}
          options={STATUS_ORDER.map((s) => ({
            value: s,
            label: GENERIC_STATUS[s],
            color: `var(--status-${s})`,
          }))}
        />
        <MultiSelect
          label="Category"
          icon="folder"
          selected={f.category}
          onChange={(category) => setFilters({ category })}
          options={catOptions}
        />
        <MultiSelect
          label="Tags"
          icon="tag"
          selected={f.tags}
          onChange={(t) => setFilters({ tags: t })}
          options={tagOptions}
          searchable
        />
        {f.tags.length > 1 && (
          <Segmented
            label="Tag match mode"
            size="sm"
            value={f.tagMode}
            onChange={(tagMode) => setFilters({ tagMode })}
            options={[
              { value: 'all', label: 'All' },
              { value: 'any', label: 'Any' },
            ]}
          />
        )}
        <MultiSelect
          label="Exclude"
          icon="hide"
          selected={f.excludeTags}
          onChange={(t) => setFilters({ excludeTags: t })}
          options={tagOptions}
          searchable
        />
        <Popover
          trigger={({ toggle, open }) => (
            <button
              type="button"
              className={`btn sm filter-btn ${moreCount ? 'is-active' : ''}`}
              aria-expanded={open}
              onClick={toggle}
            >
              <Icon name="filter" size={14} /> More
              {moreCount > 0 && <span className="badge-n">{moreCount}</span>}
            </button>
          )}
        >
          {() => (
            <div className="more-pop">
              <div className="more-grid">
                <Field label="Min score">
                  {(a) => (
                    <Input
                      {...a}
                      type="number"
                      min={1}
                      max={10}
                      value={f.minScore}
                      onChange={(e) => setFilters({ minScore: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="Max score">
                  {(a) => (
                    <Input
                      {...a}
                      type="number"
                      min={1}
                      max={10}
                      value={f.maxScore}
                      onChange={(e) => setFilters({ maxScore: e.target.value })}
                    />
                  )}
                </Field>
              </div>
              <Field label="Source / platform">
                {(a) => (
                  <Input
                    {...a}
                    placeholder="e.g. YouTube"
                    value={f.source}
                    onChange={(e) => setFilters({ source: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Media type">
                {(a) => (
                  <Select
                    {...a}
                    value={f.mediaType[0] ?? ''}
                    onChange={(e) =>
                      setFilters({ mediaType: e.target.value ? [e.target.value] : [] })
                    }
                  >
                    <option value="">Any</option>
                    {MEDIA_TYPES.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </Select>
                )}
              </Field>
              <div className="more-flags">
                {FLAGS.map(([k, l]) => (
                  <Checkbox
                    key={k}
                    label={l}
                    checked={f[k]}
                    onChange={(e) => setFilters({ [k]: e.target.checked })}
                  />
                ))}
              </div>
            </div>
          )}
        </Popover>
        <SavedViews />
        {n > 0 && (
          <button type="button" className="btn ghost sm" onClick={resetFilters}>
            Clear ({n})
          </button>
        )}
        <div className="filter-sort">
          <Select
            aria-label="Sort by"
            className="sm"
            value={f.sort}
            onChange={(e) => setFilters({ sort: e.target.value })}
          >
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
          <IconButton
            size="sm"
            icon={f.order === 'asc' ? 'arrow-up' : 'arrow-down'}
            label={f.order === 'asc' ? 'Ascending' : 'Descending'}
            onClick={() => setFilters({ order: f.order === 'asc' ? 'desc' : 'asc' })}
          />
        </div>
      </div>
      <ActiveFilters />
    </div>
  );
}
