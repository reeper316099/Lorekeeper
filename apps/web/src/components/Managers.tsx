// design-ok-file: fallback value for a native colour input, which needs a hex
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { api, get, type CategoryRow, type TagRow } from '../lib/api';
import {
  invalidateAll,
  useCategories,
  useSettings,
  useTags,
  useQueryClientInvalidate,
} from '../lib/queries';
import { useUI } from '../lib/store';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Empty,
  Field,
  Icon,
  IconButton,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Segmented,
  Select,
  Toggle,
} from './ui';

function CategoryRowView({
  c,
  all,
  index,
  count,
}: {
  c: CategoryRow;
  all: CategoryRow[];
  index: number;
  count: number;
}) {
  const qc = useQueryClient();
  const { toast, set, setFilters, resetFilters } = useUI();
  const [name, setName] = useState(c.name);
  const [del, setDel] = useState(false);
  const [moveTo, setMoveTo] = useState('');
  const siblings = all.filter((x) => x.library === c.library);
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      invalidateAll(qc);
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    }
  };
  const swap = (dir: -1 | 1) => {
    const ids = siblings.map((s) => s.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j]!, ids[index]!];
    void run(() => api('POST', '/categories/reorder', { library: c.library, ids }));
  };
  return (
    <li className="mgr-row">
      <label className="color-dot" style={{ background: c.color }} title="Change colour">
        <input
          type="color"
          aria-label={`Color for ${c.name}`}
          value={c.color}
          onChange={(e) =>
            void run(() => api('PATCH', `/categories/${c.id}`, { color: e.target.value }))
          }
        />
      </label>
      <Input
        className="mgr-name"
        aria-label={`Name of ${c.name}`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() =>
          name.trim() &&
          name !== c.name &&
          void run(() => api('PATCH', `/categories/${c.id}`, { name }))
        }
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <Button
        size="sm"
        variant="ghost"
        iconRight="chevron-right"
        className="mgr-count"
        onClick={() => {
          resetFilters();
          setFilters({ category: [c.id] });
          set({ route: 'library' });
        }}
      >
        {count} title{count === 1 ? '' : 's'}
      </Button>
      <span className="mgr-actions">
        <IconButton
          icon="chevron-up"
          size="sm"
          label="Move up"
          disabled={index === 0}
          onClick={() => swap(-1)}
        />
        <IconButton
          icon="chevron-down"
          size="sm"
          label="Move down"
          disabled={index === siblings.length - 1}
          onClick={() => swap(1)}
        />
        <IconButton
          icon="trash"
          size="sm"
          label={`Delete ${c.name}`}
          className="danger"
          onClick={() =>
            count ? setDel(true) : void run(() => api('DELETE', `/categories/${c.id}`))
          }
        />
      </span>
      {del && (
        <Modal
          size="sm"
          title={`Delete “${c.name}”`}
          description={`This category has ${count} title${count === 1 ? '' : 's'}. Choose where they should go first.`}
          onClose={() => setDel(false)}
          footer={
            <>
              <Button onClick={() => setDel(false)}>Cancel</Button>
              <Button
                variant="danger"
                className="solid"
                disabled={!moveTo}
                onClick={() => {
                  setDel(false);
                  void run(() => api('DELETE', `/categories/${c.id}?moveTo=${moveTo}`));
                }}
              >
                Move and delete
              </Button>
            </>
          }
        >
          <Field label="Move titles to">
            {(a) => (
              <Select {...a} value={moveTo} onChange={(e) => setMoveTo(e.target.value)} autoFocus>
                <option value="">Choose a category…</option>
                {siblings
                  .filter((s) => s.id !== c.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </Select>
            )}
          </Field>
        </Modal>
      )}
    </li>
  );
}

export function CategoriesPage() {
  const cats = useCategories().data ?? [];
  const qc = useQueryClient();
  const toast = useUI((s) => s.toast);
  const [library, setLibrary] = useState<'reading' | 'watching'>('reading');
  const [name, setName] = useState('');
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await api('POST', '/categories', { library, name: name.trim() });
      setName('');
      invalidateAll(qc);
    } catch (err) {
      toast({ tone: 'error', message: (err as Error).message });
    }
  };
  const exists = cats.some(
    (c) => c.library === library && c.name.toLowerCase() === name.trim().toLowerCase(),
  );
  return (
    <div className="page-pad">
      <div className="screen narrow">
        <PageHeader
          title="Categories"
          description="Shelves for your library. Colours carry through covers, charts and the sidebar."
        />
        <Card title="New category" icon="plus">
          <form onSubmit={add} className="mgr-add">
            <Segmented
              label="Library"
              value={library}
              onChange={setLibrary}
              options={[
                { value: 'reading', label: 'Reading', icon: 'book' },
                { value: 'watching', label: 'Watching', icon: 'video' },
              ]}
            />
            <Field
              className="mgr-add-name"
              label="Name"
              hint={
                exists ? undefined : 'Common names (Harem, Mystery, Sports…) get a themed colour.'
              }
              error={exists ? `“${name.trim()}” already exists in ${library}.` : undefined}
            >
              {(a) => (
                <Input
                  {...a}
                  placeholder="e.g. Mystery"
                  aria-label="New category name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              )}
            </Field>
            <Button type="submit" variant="primary" icon="plus" disabled={!name.trim() || exists}>
              Add category
            </Button>
          </form>
        </Card>
        {(['reading', 'watching'] as const).map((lib) => {
          const list = cats.filter((c) => c.library === lib);
          return (
            <Card
              key={lib}
              title={lib === 'reading' ? 'Reading' : 'Watching'}
              icon={lib === 'reading' ? 'book' : 'video'}
              action={<Badge>{list.length}</Badge>}
            >
              {list.length === 0 ? (
                <Empty compact icon="folder" title="No categories yet">
                  Add one above to start sorting your {lib} list.
                </Empty>
              ) : (
                <ul className="mgr-list">
                  {list.map((c, i) => (
                    <CategoryRowView key={c.id} c={c} all={cats} index={i} count={c.count} />
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

interface Suggestion {
  from: string;
  to: string;
  reason: string;
  distance: number;
}

export function TagsPage() {
  const tags = useTags().data ?? [];
  const settings = useSettings().data;
  const sugg = useQuery({
    queryKey: ['tag-suggestions'],
    queryFn: () => get<Suggestion[]>('/tags/suggestions'),
  });
  const qc = useQueryClient();
  const refresh = useQueryClientInvalidate();
  const { toast, setFilters, resetFilters, set } = useUI();
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [mergeInto, setMergeInto] = useState('');
  const hidden = new Set((settings?.hiddenTags ?? []).map((t) => t.toLowerCase()));
  const run = async (fn: () => Promise<unknown>, msg?: string) => {
    try {
      await fn();
      invalidateAll(qc);
      void qc.invalidateQueries({ queryKey: ['tag-suggestions'] });
      refresh(['settings']);
      if (msg) toast({ tone: 'success', message: msg });
    } catch (e) {
      toast({ tone: 'error', message: (e as Error).message });
    }
  };
  const toggleHidden = (name: string) => {
    if (!settings) return;
    const next = hidden.has(name.toLowerCase())
      ? settings.hiddenTags.filter((t) => t.toLowerCase() !== name.toLowerCase())
      : [...settings.hiddenTags, name];
    void run(() => api('PUT', '/settings', { ...settings, hiddenTags: next }));
  };
  const merge = (from: string[], to: string) =>
    run(() => api('POST', '/tags/merge', { from, to }), `Merged into “${to}”`);
  const shown = tags.filter((t) => t.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="page-pad">
      <div className="screen">
        <PageHeader
          title="Tags"
          description={`Your subject index: ${tags.length} tag${tags.length === 1 ? '' : 's'} across your library. Rename, recolour, merge or hide them.`}
        />
        {(sugg.data?.length ?? 0) > 0 && (
          <Card
            title="Cleanup suggestions"
            icon="sparkles"
            description="Nothing changes until you confirm. Merges teach future imports."
            action={<Badge tone="primary">{sugg.data!.length}</Badge>}
          >
            <ul className="mgr-list">
              {sugg.data!.map((s) => (
                <li key={`${s.from}>${s.to}`} className="mgr-row sugg-row">
                  <span className="sugg-pair">
                    <span className="chip tag">{s.from}</span>
                    <Icon name="chevron-right" size={14} />
                    <span className="chip">{s.to}</span>
                  </span>
                  <span className="sugg-reason">{s.reason}</span>
                  <span className="mgr-actions">
                    <Button
                      size="sm"
                      variant="primary"
                      icon="merge"
                      onClick={() => void merge([s.from], s.to)}
                    >
                      Merge
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon="swap"
                      onClick={() => void merge([s.to], s.from)}
                      title="Keep the other spelling"
                    >
                      Swap
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Card>
          <div className="mgr-toolbar">
            <SearchInput
              className="mgr-search"
              placeholder="Filter tags…"
              aria-label="Filter tags"
              value={q}
              onClear={() => setQ('')}
              onChange={(e) => setQ(e.target.value)}
            />
            {picked.length > 1 && (
              <form
                className="merge-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (mergeInto.trim()) {
                    void merge(picked, mergeInto.trim());
                    setPicked([]);
                    setMergeInto('');
                  }
                }}
              >
                <Input
                  className="sm"
                  placeholder={`Merge ${picked.length} tags into…`}
                  aria-label="Merge target"
                  list="tag-names"
                  value={mergeInto}
                  onChange={(e) => setMergeInto(e.target.value)}
                />
                <datalist id="tag-names">
                  {picked.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  icon="merge"
                  disabled={!mergeInto.trim()}
                >
                  Merge
                </Button>
              </form>
            )}
            {picked.length === 1 && <span className="mgr-hint">Select one more tag to merge</span>}
          </div>
          {tags.length === 0 ? (
            <Empty icon="tag" title="No tags yet">
              Tags appear as you add titles or import a spreadsheet.
            </Empty>
          ) : shown.length === 0 ? (
            <Empty compact icon="search-empty" title={`No tags match “${q}”`} />
          ) : (
            <ul className="mgr-list">
              {shown.map((t) => (
                <TagRowView
                  key={t.id}
                  t={t}
                  picked={picked.includes(t.name)}
                  onPick={() =>
                    setPicked((p) =>
                      p.includes(t.name) ? p.filter((x) => x !== t.name) : [...p, t.name],
                    )
                  }
                  hidden={hidden.has(t.name.toLowerCase())}
                  onHide={() => toggleHidden(t.name)}
                  onRename={(n) =>
                    void run(() => api('PATCH', `/tags/${encodeURIComponent(t.name)}`, { name: n }))
                  }
                  onColor={(c) =>
                    void run(() =>
                      api('PATCH', `/tags/${encodeURIComponent(t.name)}`, { color: c }),
                    )
                  }
                  onOpen={() => {
                    resetFilters();
                    setFilters({ tags: [t.name] });
                    set({ route: 'library' });
                  }}
                />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function TagRowView({
  t,
  picked,
  onPick,
  hidden,
  onHide,
  onRename,
  onColor,
  onOpen,
}: {
  t: TagRow;
  picked: boolean;
  onPick: () => void;
  hidden: boolean;
  onHide: () => void;
  onRename: (n: string) => void;
  onColor: (c: string) => void;
  onOpen: () => void;
}) {
  const [name, setName] = useState(t.name);
  return (
    <li className={`mgr-row ${picked ? 'is-picked' : ''} ${hidden ? 'is-hidden' : ''}`}>
      <Checkbox aria-label={`Select ${t.name}`} checked={picked} onChange={onPick} />
      <label
        className="color-dot sm"
        style={{ background: t.color ?? 'var(--text-muted)' }}
        title="Change colour"
      >
        <input
          type="color"
          aria-label={`Color for ${t.name}`}
          value={t.color ?? '#6b7280'}
          onChange={(e) => onColor(e.target.value)}
        />
      </label>
      <Input
        className="mgr-name"
        aria-label={`Rename ${t.name}`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name.trim() && name !== t.name && onRename(name.trim())}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
      <Button
        size="sm"
        variant="ghost"
        iconRight="chevron-right"
        className="mgr-count"
        onClick={onOpen}
      >
        {t.count} title{t.count === 1 ? '' : 's'}
      </Button>
      {t.aliases.length > 0 && (
        <span className="mgr-alias truncate" title={t.aliases.join(', ')}>
          aka {t.aliases.join(', ')}
        </span>
      )}
      <span className="mgr-actions">
        <Toggle
          label={
            <>
              Hide<span className="sr-only"> {t.name}</span>
            </>
          }
          checked={hidden}
          onChange={onHide}
        />
      </span>
    </li>
  );
}
