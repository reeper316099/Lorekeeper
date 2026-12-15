import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { Entry, Library, Status } from '@lorekeeper/shared';
import { api } from '../lib/api';
import { useLookup } from '../lib/helpers';
import { invalidateAll } from '../lib/queries';
import { useUI } from '../lib/store';
import { Button, Field, Input, Modal, Segmented, Select } from './ui';

export function QuickAdd() {
  const { quickAdd, set, filters, toast } = useUI();
  const look = useLookup();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [library, setLibrary] = useState<Library>('reading');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<Status>('planned');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!quickAdd) return;
    const lib: Library = filters.library === 'watching' ? 'watching' : 'reading';
    setLibrary(lib);
    setTitle('');
    setTouched(false);
    setStatus('planned');
  }, [quickAdd, filters.library]);

  const cats = look.cats.filter((c) => c.library === library);
  useEffect(() => {
    if (!cats.some((c) => c.id === categoryId))
      setCategoryId(
        filters.category.find((id) => cats.some((c) => c.id === id)) ?? cats[0]?.id ?? '',
      );
  }, [library, cats.length]);

  if (!quickAdd) return null;
  const close = () => set({ quickAdd: false });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!title.trim() || !categoryId) return;
    setBusy(true);
    try {
      const created = await api<Entry>('POST', '/entries', {
        title: title.trim(),
        categoryId,
        status,
      });
      invalidateAll(qc);
      toast({
        tone: 'success',
        message: `Added “${created.title}”`,
        action: { label: 'Open', run: () => set({ drawerId: created.id }) },
      });
      close();
    } catch (err) {
      toast({ tone: 'error', message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const titleError = touched && !title.trim() ? 'Give the title a name.' : undefined;
  return (
    <Modal
      title="Add a title"
      description="It lands in your library right away; fill in the rest from its details."
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button
            type="submit"
            form="qa-form"
            variant="primary"
            icon="plus"
            loading={busy}
            disabled={!categoryId}
          >
            Add title
          </Button>
        </>
      }
    >
      <form id="qa-form" onSubmit={submit} className="qa-form" noValidate>
        <Field label="Title" error={titleError}>
          {(a) => (
            <Input
              {...a}
              ref={ref}
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => title && setTouched(true)}
              placeholder="What are you tracking?"
            />
          )}
        </Field>
        <Segmented
          label="Library"
          value={library}
          onChange={setLibrary}
          options={[
            { value: 'reading', label: 'Reading', icon: 'book' },
            { value: 'watching', label: 'Watching', icon: 'video' },
          ]}
        />
        <div className="row2">
          <Field label="Category">
            {(a) => (
              <Select {...a} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Status">
            {(a) => (
              <Select {...a} value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                {look.statusOptions(library).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        {cats.length === 0 && (
          <div className="callout">
            No categories in this library yet. Import a spreadsheet or create a category first.
          </div>
        )}
      </form>
    </Modal>
  );
}
