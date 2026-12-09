'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DataTable } from '@/components/ui/table/data-table';
import { DataTableToolbar } from '@/components/ui/table/data-table-toolbar';
import { DataTableColumnHeader } from '@/components/ui/table/data-table-column-header';
import { uploadBlogFile } from '@/lib/upload';
import { useDataTable } from '@/hooks/use-data-table';
import { blogEditionOptions } from '../api/queries';
import { reorderBlogEntries, saveBlogEdition, saveJournalSettings } from '../api/service';
import {
  editionSettings,
  type BlogSubpage,
  type EditionEntry,
  type EditionFields,
  type EditionMedia,
  type EditionSection,
  type JournalSettings
} from '../api/types';
import { BlogDatePicker } from './blog-date-picker';
import { BlogEntryActions } from './blog-entry-actions';
import { SubpageEditor } from './subpage-editor';
import { BlogCoverImage } from './blog-cover-image';
import { useCoverSelection } from './use-cover-selection';

const fieldClass = 'grid gap-1.5 text-sm font-medium';
const emptyMedia: EditionMedia = {
  title: '',
  summary: '',
  eyebrow: null,
  date: null,
  readingMinutes: null,
  coverImageKey: null,
  image: null
};

export function JournalEditor({ section }: { section: EditionSection }) {
  const { data, isPending, refetch } = useQuery(blogEditionOptions(section));
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<EditionEntry | null | undefined>(undefined);
  const reorder = useMutation({
    mutationFn: ({ expectedIds, ids }: { expectedIds: string[]; ids: string[] }) =>
      reorderBlogEntries(section, expectedIds, ids),
    onSuccess: async () => {
      toast.success('Article order updated');
      await queryClient.invalidateQueries({ queryKey: ['blog', 'edition', section] });
    },
    onError: async () => {
      toast.error('Could not change the order. Reloaded the latest items.');
      await queryClient.invalidateQueries({ queryKey: ['blog', 'edition', section] });
    }
  });

  if (isPending) return <p role='status'>Loading articles…</p>;
  if (!data)
    return (
      <div className='flex items-center gap-3'>
        <p role='alert'>Articles could not be loaded.</p>
        <Button onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  if (editing !== undefined)
    return (
      <EditionEditor section={section} entry={editing} onClose={() => setEditing(undefined)} />
    );

  const moveArticle = (index: number, direction: -1 | 1) => {
    if (reorder.isPending) return;
    const expectedIds = data.blogCards.map((entry) => entry.id);
    const destination = index + direction;
    if (destination < 0 || destination >= expectedIds.length) return;
    const ids = [...expectedIds];
    [ids[index], ids[destination]] = [ids[destination], ids[index]];
    reorder.mutate({ expectedIds, ids });
  };

  return (
    <div className='space-y-4'>
      <SectionHeadingEditor
        key={data.blogPageSettings.updatedAt}
        section={section}
        settings={data.blogPageSettings}
      />
      <div className='space-y-4'>
        <div className='flex items-center justify-between gap-3'>
          <h2 className='text-lg font-semibold'>Articles</h2>
          <Button type='button' onClick={() => setEditing(null)}>
            Add article
          </Button>
        </div>
        <JournalArticlesTable
          section={section}
          entries={data.blogCards}
          moving={reorder.isPending}
          onMove={moveArticle}
          onEdit={setEditing}
        />
      </div>
    </div>
  );
}

type JournalArticlesTableProps = {
  section: EditionSection;
  entries: EditionEntry[];
  moving: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
  onEdit: (entry: EditionEntry) => void;
};

function journalArticleColumns({
  section,
  entries,
  moving,
  onMove,
  onEdit
}: JournalArticlesTableProps): ColumnDef<EditionEntry>[] {
  return [
    {
      id: 'image',
      header: 'Image',
      cell: ({ row }) =>
        row.original.edition.main.image ? (
          <BlogCoverImage src={row.original.edition.main.image} thumbnail />
        ) : (
          <span className='text-xs text-muted-foreground'>No image</span>
        )
    },
    {
      id: 'title',
      accessorFn: (entry) => entry.edition.main.title,
      header: ({ column }) => <DataTableColumnHeader column={column} title='Title' />,
      cell: ({ row }) => <span className='font-medium'>{row.original.edition.main.title}</span>,
      meta: { label: 'Title', placeholder: 'Search articles…', variant: 'text' },
      enableColumnFilter: true
    },
    {
      id: 'details',
      header: section === 'featured' ? 'Topic' : 'Publisher',
      cell: ({ row }) => {
        const edition = row.original.edition;
        return (
          <span className='text-muted-foreground'>
            {(section === 'featured' ? edition.category : edition.publisher) ?? '—'}
          </span>
        );
      }
    },
    {
      id: 'actions',
      enableHiding: false,
      cell: ({ row }) => (
        <BlogEntryActions
          section={section}
          entry={row.original}
          position={row.index}
          total={entries.length}
          isMoving={moving}
          onMove={(direction) => onMove(row.index, direction)}
          onEdit={() => onEdit(row.original)}
        />
      )
    }
  ];
}

function JournalArticlesTable(props: JournalArticlesTableProps) {
  const { entries } = props;
  const { table } = useDataTable({
    data: entries,
    columns: journalArticleColumns(props),
    pageCount: Math.max(1, Math.ceil(entries.length / 20)),
    shallow: true,
    initialState: {
      columnPinning: { right: ['actions'] },
      pagination: { pageIndex: 0, pageSize: 20 }
    }
  });
  return (
    <div className='flex min-h-[420px] flex-col'>
      <DataTable table={table}>
        <DataTableToolbar table={table} />
      </DataTable>
    </div>
  );
}

function SectionHeadingEditor({
  section,
  settings
}: {
  section: EditionSection;
  settings: JournalSettings;
}) {
  const queryClient = useQueryClient();
  const titleId = useId();
  const fields = editionSettings[section];
  const [title, setTitle] = useState(settings[fields.title]);
  const [description, setDescription] = useState(
    fields.description ? settings[fields.description] : ''
  );
  const save = useMutation({
    mutationFn: saveJournalSettings,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['blog', 'edition'] });
      toast.success('Section heading updated');
    },
    onError: () => toast.error('Could not save the heading. Reload the section and try again.')
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Section heading</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (save.isPending || !title.trim() || (fields.description && !description.trim()))
              return;
            save.mutate({
              expectedUpdatedAt: settings.updatedAt,
              [fields.title]: title.trim(),
              ...(fields.description && { [fields.description]: description.trim() })
            });
          }}
        >
          <fieldset disabled={save.isPending} className='space-y-3'>
            <div className={fieldClass}>
              <label htmlFor={titleId}>Section title</label>
              <Input
                id={titleId}
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            {fields.description && (
              <div className={fieldClass}>
                <label htmlFor='journal-section-description'>Section description</label>
                <Textarea
                  id='journal-section-description'
                  required
                  maxLength={300}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
            )}
            <Button type='submit' variant='outline'>
              {save.isPending ? 'Saving…' : 'Save heading'}
            </Button>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

function EditionEditor({
  section,
  entry,
  onClose
}: {
  section: EditionSection;
  entry: EditionEntry | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const fieldId = useId();
  const existing = entry?.edition;
  const [main, setMain] = useState<EditionMedia>(
    () =>
      existing?.main ?? {
        ...emptyMedia,
        date: section === 'featured' ? null : format(new Date(), 'yyyy-MM-dd')
      }
  );
  const [detail, setDetail] = useState<EditionMedia>(() => existing?.detail ?? emptyMedia);
  const [category, setCategory] = useState(existing?.category ?? '');
  const [publisher, setPublisher] = useState(existing?.publisher ?? '');
  const [sourceUrl, setSourceUrl] = useState(existing?.sourceUrl ?? '');
  const [subpage, setSubpage] = useState<BlogSubpage | null | undefined>(existing?.subpage);
  const [articleId, setArticleId] = useState(entry?.id);
  const [uploading, setUploading] = useState(false);
  const [cover, selectCover] = useCoverSelection();
  const uploaded = useRef(new Map<File, string>());
  const submitting = useRef(false);
  const save = useMutation({
    mutationFn: async () => {
      async function upload(fields: EditionMedia, file: File | null): Promise<EditionFields> {
        const { image: _preview, ...input } = fields;
        if (!file) return input;
        const key = uploaded.current.get(file) ?? (await uploadBlogFile(file));
        uploaded.current.set(file, key);
        return { ...input, coverImageKey: key };
      }
      const mainFields = await upload(main, cover?.file ?? null);
      const { image: _detailPreview, ...detailFields } = detail;
      return saveBlogEdition({
        id: articleId,
        section,
        category: category.trim() || null,
        publisher: publisher || null,
        sourceUrl: sourceUrl || null,
        main: mainFields,
        detail: { ...detailFields, coverImageKey: mainFields.coverImageKey },
        sections: existing?.sections ?? [],
        subpage
      });
    },
    onSuccess: async ({ saveBlogEdition: savedArticleId }) => {
      setArticleId(savedArticleId);
      await queryClient.invalidateQueries({ queryKey: ['blog', 'edition'] });
      toast.success('Article saved');
    },
    onSettled: () => {
      submitting.current = false;
    }
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || uploading) return;
    if ((subpage?.html.length ?? 0) > 60000)
      return toast.error('Shorten the formatted article before saving.');
    if (section === 'featured' && !category.trim()) return toast.error('Enter a topic');
    if (section === 'news' && !main.date) return toast.error('Choose a release date');
    if (detail.readingMinutes === 0 || main.readingMinutes === 0)
      return toast.error('Enter a valid whole number of minutes');
    submitting.current = true;
    save.mutate();
  }

  return (
    <form onSubmit={submit}>
      <div className='mb-4 flex justify-end'>
        <Button type='button' variant='outline' onClick={onClose}>
          Back to articles
        </Button>
      </div>
      <fieldset disabled={save.isPending} className='space-y-4'>
        <Card>
          <CardHeader>
            <CardTitle>Main page</CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            {section === 'featured' && (
              <div className={fieldClass}>
                <label htmlFor='journal-topic'>Topic</label>
                <Input
                  id='journal-topic'
                  required
                  maxLength={100}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                />
              </div>
            )}
            {section === 'news' && (
              <div className={fieldClass}>
                <label htmlFor={`${fieldId}-publisher`}>Publisher</label>
                <Input
                  id={`${fieldId}-publisher`}
                  required
                  maxLength={180}
                  value={publisher}
                  onChange={(event) => setPublisher(event.target.value)}
                />
              </div>
            )}
            <MediaEditor
              fields={main}
              onChange={setMain}
              previewUrl={cover?.previewUrl}
              onFile={selectCover}
              showDescription={section !== 'featured'}
              dateMode={section === 'featured' ? 'none' : 'date'}
              disabled={save.isPending}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Article subpage</CardTitle>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className={fieldClass}>
              <label htmlFor={`${fieldId}-eyebrow`}>Eyebrow</label>
              <Input
                id={`${fieldId}-eyebrow`}
                maxLength={100}
                value={detail.eyebrow ?? ''}
                onChange={(event) => setDetail({ ...detail, eyebrow: event.target.value })}
              />
            </div>
            <MediaEditor
              fields={detail}
              onChange={setDetail}
              showDescription
              dateMode='choice'
              allowAutomatic
              disabled={save.isPending}
              showImage={false}
            />
            {section === 'news' && (
              <div className={fieldClass}>
                <label htmlFor={`${fieldId}-source`}>Source link (optional)</label>
                <Input
                  id={`${fieldId}-source`}
                  type='url'
                  maxLength={1000}
                  value={sourceUrl}
                  onChange={(event) => setSourceUrl(event.target.value)}
                />
              </div>
            )}
            <SubpageEditor
              value={subpage}
              sections={existing?.sections ?? []}
              disabled={save.isPending}
              onChange={setSubpage}
              onBusyChange={setUploading}
            />
          </CardContent>
        </Card>
        {save.isError && (
          <p role='alert' className='text-sm text-destructive'>
            The article could not be saved. Check the fields and try again.
          </p>
        )}
        <div className='flex gap-2'>
          <Button type='submit' disabled={uploading}>
            {save.isPending ? 'Saving…' : articleId ? 'Save article' : 'Create article'}
          </Button>
          <Button type='button' variant='outline' onClick={onClose}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

function MediaEditor({
  fields,
  onChange,
  previewUrl,
  onFile,
  showDescription,
  dateMode,
  allowAutomatic = false,
  disabled,
  showImage = true
}: {
  fields: EditionMedia;
  onChange: (fields: EditionMedia) => void;
  previewUrl?: string;
  onFile?: (file: File | null) => void;
  showDescription: boolean;
  dateMode: 'none' | 'date' | 'choice';
  allowAutomatic?: boolean;
  disabled: boolean;
  showImage?: boolean;
}) {
  const id = useId();
  const [mode, setMode] = useState(
    fields.readingMinutes != null ? 'time' : fields.date ? 'date' : 'automatic'
  );
  const previousDate = useRef(fields.date);
  const previousMinutes = useRef(fields.readingMinutes);
  const image = previewUrl ?? fields.image;
  const choices = [
    { value: 'date', label: 'Date' },
    { value: 'time', label: 'Reading time' },
    { value: 'automatic', label: 'Automatic reading time' }
  ];
  return (
    <div className='space-y-3'>
      <div className={fieldClass}>
        <label htmlFor={`${id}-title`}>Title</label>
        <Input
          id={`${id}-title`}
          required
          maxLength={180}
          value={fields.title}
          onChange={(event) => onChange({ ...fields, title: event.target.value })}
        />
      </div>
      {showDescription && (
        <div className={fieldClass}>
          <label htmlFor={`${id}-description`}>Description</label>
          <Textarea
            id={`${id}-description`}
            required
            maxLength={500}
            value={fields.summary}
            onChange={(event) => onChange({ ...fields, summary: event.target.value })}
          />
        </div>
      )}
      {dateMode === 'choice' && (
        <div className={fieldClass}>
          <label htmlFor={`${id}-info`}>Date or reading time</label>
          <Select
            value={mode}
            disabled={disabled}
            onValueChange={(value) => {
              if (!value) return;
              setMode(value);
              onChange({
                ...fields,
                date:
                  value === 'date'
                    ? (previousDate.current ?? format(new Date(), 'yyyy-MM-dd'))
                    : null,
                readingMinutes: value === 'time' ? (previousMinutes.current ?? 0) : null
              });
            }}
          >
            <SelectTrigger id={`${id}-info`} className='w-full'>
              <SelectValue>{choices.find((choice) => choice.value === mode)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {choices
                .filter((choice) => choice.value !== 'automatic' || allowAutomatic)
                .map((choice) => (
                  <SelectItem key={choice.value} value={choice.value}>
                    {choice.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
      )}
      {(dateMode === 'date' || (dateMode === 'choice' && mode === 'date')) && (
        <BlogDatePicker
          id={`${id}-date`}
          value={fields.date}
          disabled={disabled}
          onChange={(date) => {
            previousDate.current = date;
            onChange({ ...fields, date });
          }}
        />
      )}
      {dateMode === 'choice' && mode === 'time' && (
        <div className={fieldClass}>
          <label htmlFor={`${id}-minutes`}>Reading time (minutes)</label>
          <Input
            id={`${id}-minutes`}
            required
            inputMode='numeric'
            pattern='[1-9][0-9]*'
            maxLength={9}
            value={fields.readingMinutes || ''}
            onChange={(event) => {
              if (!/^\d*$/.test(event.target.value)) return;
              previousMinutes.current = Number(event.target.value);
              onChange({ ...fields, readingMinutes: previousMinutes.current });
            }}
          />
        </div>
      )}
      {showImage && (
        <>
          <div className={fieldClass}>
            <label htmlFor={`${id}-image`}>Image</label>
            <Input
              id={`${id}-image`}
              type='file'
              accept='image/jpeg,image/png,image/webp,image/avif,image/gif'
              onChange={(event) => {
                const selected = event.currentTarget.files?.[0];
                if (selected) onFile?.(selected);
                event.currentTarget.value = '';
              }}
            />
          </div>
          {image && <BlogCoverImage src={image} />}
          {(previewUrl || fields.coverImageKey) && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => {
                onFile?.(null);
                onChange({ ...fields, coverImageKey: null, image: null });
              }}
            >
              Remove image
            </Button>
          )}
        </>
      )}
    </div>
  );
}
