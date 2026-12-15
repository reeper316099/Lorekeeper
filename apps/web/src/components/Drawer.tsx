import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  emptyProgress,
  parseLink,
  type ActivityRecord,
  type Entry,
  type Link,
} from '@lorekeeper/shared';
import { api, get } from '../lib/api';
import { behindOf, timeAgo, useLookup } from '../lib/helpers';
import {
  invalidateAll,
  progressFrom,
  useDeleteEntry,
  useEntry,
  useProgress,
  useTags,
  useUpdateEntry,
} from '../lib/queries';
import { useUI } from '../lib/store';
import { AniListPanel } from './AniList';
import {
  Badge,
  Button,
  Cover,
  Field,
  Icon,
  IconButton,
  Input,
  ProgressBar,
  Select,
  Sheet,
  Skeleton,
  Textarea,
} from './ui';
import { ScoreSelect, StatusSelect } from './cells';

function TagEditor({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const all = useTags().data ?? [];
  const [text, setText] = useState('');
  const lc = text.trim().toLowerCase();
  const suggestions = lc
    ? all
        .filter(
          (t) =>
            t.name.toLowerCase().includes(lc) &&
            !tags.some((x) => x.toLowerCase() === t.name.toLowerCase()),
        )
        .slice(0, 6)
    : [];
  const add = (t: string) => {
    const v = t.trim();
    if (v && !tags.some((x) => x.toLowerCase() === v.toLowerCase())) onChange([...tags, v]);
    setText('');
  };
  return (
    <div className="tag-editor">
      {tags.map((t) => (
        <span key={t} className="chip tag">
          {t}
          <button
            type="button"
            className="chip-x"
            aria-label={`Remove tag ${t}`}
            onClick={() => onChange(tags.filter((x) => x !== t))}
          >
            <Icon name="close" size={12} />
          </button>
        </span>
      ))}
      <input
        value={text}
        placeholder={tags.length ? '' : 'Add tags…'}
        aria-label="Add tag"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            add(text);
          } else if (e.key === 'Backspace' && !text && tags.length) onChange(tags.slice(0, -1));
        }}
        onBlur={() => text.trim() && add(text)}
      />
      {suggestions.length > 0 && (
        <div className="pop tag-suggest" role="listbox" aria-label="Tag suggestions">
          {suggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              className="pop-item"
              role="option"
              aria-selected="false"
              onMouseDown={(e) => {
                e.preventDefault();
                add(s.name);
              }}
            >
              {s.name} <span className="nav-count">{s.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type LinkHint = 'site' | 'youtube' | 'other';

/** View, add, edit and remove the entry's links. Pasted text is normalized (scheme-less URLs get https://). */
function LinksEditor({ links, onChange }: { links: Link[]; onChange: (links: Link[]) => void }) {
  const [text, setText] = useState('');
  const [hint, setHint] = useState<LinkHint>('site');
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  const add = () => {
    const l = parseLink(text, hint);
    if (!l) return;
    // The first link fills the main spreadsheet column ("YouTube Link"/"Link"), later ones "Other Links".
    onChange([
      ...links,
      { ...l, slot: links.some((x) => x.slot === 'primary') ? 'other' : 'primary' },
    ]);
    setText('');
  };
  const remove = (i: number) => onChange(links.filter((_, j) => j !== i));
  const save = (i: number) => {
    const old = links[i]!;
    const l = parseLink(draft, old.kind === 'anilist' ? 'other' : old.kind);
    if (!l) remove(i);
    else onChange(links.map((x, j) => (j === i ? { ...l, slot: old.slot } : x)));
    setEditing(null);
  };

  return (
    <div className="links-editor">
      {links.length === 0 && (
        <p className="card-empty">
          No links yet. Add a YouTube recap, a reading site, or any note.
        </p>
      )}
      {links.length > 0 && (
        <ul className="link-list">
          {links.map((l, i) => {
            const label = l.label ?? l.url ?? l.raw ?? '';
            return editing === i ? (
              <li key={i}>
                <form
                  className="link-edit"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save(i);
                  }}
                >
                  <Input
                    aria-label="Edit link"
                    className="sm"
                    value={draft}
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditing(null);
                      }
                    }}
                  />
                  <Button type="submit" size="sm" variant="primary">
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </form>
              </li>
            ) : (
              <li key={i} className="link-row">
                <span className={`link-icon ${l.kind === 'youtube' ? 'yt' : ''}`}>
                  <Icon name={l.kind === 'youtube' ? 'video' : 'link'} size={15} />
                </span>
                <span className="link-text">
                  {l.url ? (
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate"
                      title={l.url}
                    >
                      {label}
                    </a>
                  ) : (
                    <span className="truncate" title={label}>
                      {label}
                    </span>
                  )}
                  {(l.channel || l.date) && (
                    <span className="link-meta">
                      {l.channel && <Badge>{l.channel}</Badge>}
                      {l.date && <span>{l.date}</span>}
                    </span>
                  )}
                </span>
                <span className="link-actions">
                  <IconButton
                    icon="edit"
                    size="sm"
                    label={`Edit link ${label}`}
                    onClick={() => {
                      setDraft(l.raw ?? l.url ?? l.label ?? '');
                      setEditing(i);
                    }}
                  />
                  <IconButton
                    icon="close"
                    size="sm"
                    label={`Remove link ${label}`}
                    onClick={() => remove(i)}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <form
        className="link-add"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Select
          aria-label="Link type"
          className="sm"
          value={hint}
          onChange={(e) => setHint(e.target.value as LinkHint)}
        >
          <option value="site">Website</option>
          <option value="youtube">YouTube</option>
          <option value="other">Other</option>
        </Select>
        <Input
          aria-label="Add a link"
          className="sm"
          placeholder="Paste a link or note…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" size="sm" icon="plus" disabled={!text.trim()}>
          Add
        </Button>
      </form>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
  action,
}: {
  title: string;
  icon: Parameters<typeof Icon>[0]['name'];
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="d-section">
      <header className="d-section-head">
        <h3>
          <Icon name={icon} size={15} /> {title}
        </h3>
        {action}
      </header>
      {children}
    </section>
  );
}

function Body({ entry }: { entry: Entry }) {
  const look = useLookup();
  const update = useUpdateEntry();
  const progress = useProgress();
  const del = useDeleteEntry();
  const qc = useQueryClient();
  const { set } = useUI();
  const color = look.color(entry);
  const patch = (p: Record<string, unknown>) => update.mutate({ id: entry.id, patch: p });
  const activity = useQuery({
    queryKey: ['activity', entry.id],
    queryFn: () => get<ActivityRecord[]>(`/entries/${entry.id}/activity`),
  });
  const [title, setTitle] = useState(entry.title);
  const [cur, setCur] = useState(entry.current.raw ?? '');
  const [yt, setYt] = useState(entry.consumedUpTo.raw ?? '');
  const [src, setSrc] = useState(entry.sources.join(', '));
  const [notes, setNotes] = useState(entry.notes);
  const behind = behindOf(entry);
  const units = entry.library === 'reading' ? 'chapter' : 'episode';
  const sameLib = look.cats.filter((c) => c.library === entry.library);

  const commitProgress = (
    raw: string,
    key: 'current' | 'consumedUpTo',
    original: string | null,
  ) => {
    if (raw.trim() === (original ?? '')) return;
    if (key === 'current' && raw.trim())
      progress.mutate({ id: entry.id, body: { set: raw.trim() } });
    else patch({ [key]: raw.trim() ? progressFrom(raw) : emptyProgress() });
  };
  const saveNotes = (k: keyof Entry['notes']) => {
    if ((notes[k] ?? null) !== (entry.notes[k] ?? null))
      patch({ notes: { [k]: notes[k]?.trim() ? notes[k] : null } });
  };

  const canStep = !(entry.current.kind !== null && entry.current.number === null);
  const close = () => set({ drawerId: null });

  return (
    <Sheet
      label="Title details"
      onClose={close}
      header={
        <div className="d-head">
          <Cover entry={entry} color={color} size={64} radius={10} />
          <div className="d-head-text">
            <input
              className="d-title"
              aria-label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => title.trim() && title !== entry.title && patch({ title: title.trim() })}
            />
            <div className="d-meta">
              <span className="cat-chip">
                <span className="cat-dot" style={{ background: color }} aria-hidden="true" />
                {look.catName(entry)}
              </span>
              <span className="d-meta-sep" aria-hidden="true">
                ·
              </span>
              <span className="d-meta-type">
                {entry.mediaType !== 'unknown' ? entry.mediaType : entry.library}
              </span>
              {entry.season && (
                <>
                  <span className="d-meta-sep" aria-hidden="true">
                    ·
                  </span>
                  <span>Season {entry.season}</span>
                </>
              )}
            </div>
          </div>
          <div className="d-head-actions">
            <IconButton
              icon="star"
              filled={entry.favorite}
              label="Toggle favorite"
              aria-pressed={entry.favorite}
              className={entry.favorite ? 'is-fav' : ''}
              onClick={() => patch({ favorite: !entry.favorite })}
            />
            <IconButton icon="close" label="Close details" onClick={close} />
          </div>
        </div>
      }
      footer={
        <>
          <span className="d-updated">Updated {timeAgo(entry.updatedAt)}</span>
          <div className="spacer" />
          <Button
            variant="danger"
            icon="trash"
            onClick={() => {
              close();
              del.mutate(entry);
            }}
          >
            Delete
          </Button>
        </>
      }
    >
      <div className="d-quick">
        <div className="d-quick-row">
          <div className="d-quick-item">
            <span className="field-label">Status</span>
            <StatusSelect entry={entry} />
          </div>
          <div className="d-quick-item">
            <span className="field-label">Score</span>
            <ScoreSelect entry={entry} />
          </div>
        </div>
        <div className="d-progress">
          <label className="field-label" htmlFor="cur">
            Currently on {units}
          </label>
          <div className="d-stepper">
            <IconButton
              icon="minus"
              variant="secondary"
              label="Decrease"
              disabled={!canStep}
              onClick={() => {
                progress.mutate({ id: entry.id, body: { delta: -1 } });
                if (entry.current.number) setCur(String(entry.current.number - 1));
              }}
            />
            <input
              id="cur"
              className="d-stepper-input t-num"
              value={cur}
              onChange={(e) => setCur(e.target.value)}
              onBlur={() => commitProgress(cur, 'current', entry.current.raw)}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            />
            <IconButton
              icon="plus"
              variant="primary"
              label="Increase"
              disabled={!canStep}
              onClick={() => {
                progress.mutate({ id: entry.id, body: { delta: 1 } });
                setCur(String((entry.current.number ?? 0) + 1));
              }}
            />
            <span className="d-of t-num">
              of {entry.totalUnits ?? '?'} {units}s
            </span>
          </div>
          {entry.current.number !== null && entry.totalUnits ? (
            <ProgressBar
              value={entry.current.number}
              max={entry.totalUnits}
              label={`${units} progress`}
            />
          ) : null}
          {behind > 0 && (
            <Badge tone="warning" icon="clock">
              You’re {behind} {units}
              {behind === 1 ? '' : 's'} ahead of the recap you watch
            </Badge>
          )}
        </div>
      </div>

      <Section title="Details" icon="file">
        <div className="d-grid">
          <Field label="Category">
            {(a) => (
              <Select
                {...a}
                value={entry.categoryId}
                onChange={(e) =>
                  void api('POST', `/entries/${entry.id}/move`, {
                    categoryId: e.target.value,
                  }).then(() => invalidateAll(qc))
                }
              >
                {sameLib.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label={entry.library === 'reading' ? 'Watched on YouTube up to' : 'Watched until'}>
            {(a) => (
              <Input
                {...a}
                value={yt}
                onChange={(e) => setYt(e.target.value)}
                onBlur={() => commitProgress(yt, 'consumedUpTo', entry.consumedUpTo.raw)}
              />
            )}
          </Field>
          <Field label={`Total ${units}s`}>
            {(a) => (
              <Input
                {...a}
                type="number"
                min={0}
                defaultValue={entry.totalUnits ?? ''}
                onBlur={(e) => {
                  const v = e.target.value ? Number(e.target.value) : null;
                  if (v !== entry.totalUnits) patch({ totalUnits: v });
                }}
              />
            )}
          </Field>
          {entry.library === 'watching' && (
            <Field label="Season">
              {(a) => (
                <Input
                  {...a}
                  defaultValue={entry.season ?? ''}
                  onBlur={(e) => {
                    const v = e.target.value.trim() || null;
                    if (v !== entry.season) patch({ season: v });
                  }}
                />
              )}
            </Field>
          )}
          <Field
            className="d-wide"
            label={entry.library === 'reading' ? 'Reading method' : 'Watch platform'}
            hint="Comma separated"
          >
            {(a) => (
              <Input
                {...a}
                value={src}
                onChange={(e) => setSrc(e.target.value)}
                onBlur={() => {
                  const v = src
                    .split(',')
                    .map((x) => x.trim())
                    .filter(Boolean);
                  if (v.join() !== entry.sources.join()) patch({ sources: v });
                }}
              />
            )}
          </Field>
        </div>
      </Section>

      <Section title="Tags" icon="tag">
        <TagEditor tags={entry.tags} onChange={(t) => patch({ tags: t })} />
      </Section>

      <Section title="Notes" icon="edit">
        {(['extra1', 'general', 'extra2'] as const).map((k) => (
          <Field key={k} label={look.noteLabel(k)}>
            {(a) => (
              <Textarea
                {...a}
                value={notes[k] ?? ''}
                onChange={(e) => setNotes({ ...notes, [k]: e.target.value })}
                onBlur={() => saveNotes(k)}
              />
            )}
          </Field>
        ))}
      </Section>

      <Section title="Links" icon="link">
        <LinksEditor links={entry.links} onChange={(links) => patch({ links })} />
      </Section>

      <AniListPanel entry={entry} />

      <Section title="Activity" icon="activity">
        {activity.data?.length ? (
          <ol className="timeline">
            {activity.data.slice(0, 12).map((a, i) => (
              <li key={i}>
                <span className="timeline-dot" aria-hidden="true" />
                <span className="timeline-text">
                  {a.kind === 'progress'
                    ? `Progress ${String(a.from ?? '—')} → ${String(a.to ?? '—')}`
                    : a.kind === 'status'
                      ? `Status ${String(a.from ?? '—')} → ${String(a.to ?? '—')}`
                      : a.kind}
                </span>
                <time className="timeline-time" dateTime={a.at}>
                  {timeAgo(a.at)}
                </time>
              </li>
            ))}
          </ol>
        ) : (
          <p className="card-empty">No activity yet</p>
        )}
      </Section>
    </Sheet>
  );
}

export function Drawer() {
  const { drawerId, set } = useUI();
  const { data: entry, isError } = useEntry(drawerId);
  useEffect(() => {
    if (isError) set({ drawerId: null });
  }, [isError, set]);
  if (!drawerId) return null;
  if (!entry)
    return (
      <Sheet label="Title details" onClose={() => set({ drawerId: null })}>
        <div className="d-loading" aria-busy="true">
          <Skeleton height={88} radius={12} />
          <Skeleton height={120} radius={12} />
          <Skeleton height={220} radius={12} />
        </div>
      </Sheet>
    );
  return <Body key={entry.id} entry={entry} />;
}
