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
import { blogCardsOptions } from '../api/queries';
import { reorderBlogEntries, saveBlogCard } from '../api/service';
import { blogTabs, type BlogCard, type BlogCardInput, type EditionSection } from '../api/types';
import { BlogEntryActions } from './blog-entry-actions';
import { BlogDatePicker } from './blog-date-picker';
import { JournalEditor } from './journal-editor';
import { SubpageEditor } from './subpage-editor';
import { BlogCoverImage } from './blog-cover-image';
import { useCoverSelection } from './use-cover-selection';

const labelClass = 'grid gap-1.5 text-sm font-medium';

function dateValue(card: BlogCard | null) {
  if (!card) return format(new Date(), 'yyyy-MM-dd');
  const savedDate = card.displayDate ?? card.publishedAt;
  return savedDate?.slice(0, 10) ?? null;
}

export default function BlogManager() {
  const [section, setSection] = useState<'blog' | EditionSection>('blog');
  return (
    <div className='space-y-4'>
      <nav aria-label='Blog sections' className='flex flex-wrap gap-2'>
        {(Object.keys(blogTabs) as (keyof typeof blogTabs)[]).map((tab) => (
          <Button
            key={tab}
            type='button'
            variant={section === tab ? 'secondary' : 'outline'}
            aria-pressed={section === tab}
            onClick={() => setSection(tab)}
          >
            {blogTabs[tab]}
          </Button>
        ))}
      </nav>
      {section === 'blog' ? <BlogCards /> : <JournalEditor key={section} section={section} />}
    </div>
  );
}

function BlogCards() {
  const { data, isPending, refetch } = useQuery(blogCardsOptions);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<BlogCard | null | undefined>(undefined);
  const reorder = useMutation({
    mutationFn: ({ expectedIds, ids }: { expectedIds: string[]; ids: string[] }) =>
      reorderBlogEntries('blog', expectedIds, ids),
    onSuccess: async () => {
      toast.success('Blog card order updated');
      await queryClient.invalidateQueries({ queryKey: ['blog', 'cards'] });
    },
    onError: async () => {
      toast.error('Could not change the order. Reloaded the latest items.');
      await queryClient.invalidateQueries({ queryKey: ['blog', 'cards'] });
    }
  });
  const moveCard = (index: number, direction: -1 | 1) => {
    if (!data || reorder.isPending) return;
    const ids = data.map((card) => card.id);
    const destination = index + direction;
    if (destination < 0 || destination >= ids.length) return;
    [ids[index], ids[destination]] = [ids[destination], ids[index]];
    reorder.mutate({ expectedIds: data.map((card) => card.id), ids });
  };

  if (editing !== undefined) {
    return (
      <BlogCardEditor
        key={editing?.id ?? 'new'}
        card={editing}
        onClose={() => setEditing(undefined)}
      />
    );
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between gap-3'>
        <h2 className='text-lg font-semibold'>Blog cards</h2>
        <Button type='button' onClick={() => setEditing(null)}>
          Add card
        </Button>
      </div>
      {isPending && (
        <p role='status' className='py-5 text-sm text-muted-foreground'>
          Loading blog cards…
        </p>
      )}
      {!isPending && !data && (
        <div className='flex flex-wrap items-center gap-3 py-5'>
          <p role='alert' className='text-sm'>
            Blog cards could not be loaded.
          </p>
          <Button type='button' variant='outline' onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      )}
      {data && (
        <BlogCardsTable
          cards={data}
          moving={reorder.isPending}
          onMove={moveCard}
          onEdit={(card) => setEditing(card)}
        />
      )}
    </div>
  );
}

type BlogCardsTableProps = {
  cards: BlogCard[];
  moving: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
  onEdit: (card: BlogCard) => void;
};

function blogCardColumns({
  cards,
  moving,
  onMove,
  onEdit
}: BlogCardsTableProps): ColumnDef<BlogCard>[] {
  return [
    {
      id: 'image',
      header: 'Image',
      cell: ({ row }) =>
        row.original.coverImageUrl ? (
          <BlogCoverImage src={row.original.coverImageUrl} thumbnail />
        ) : (
          <span className='text-xs text-muted-foreground'>No image</span>
        )
    },
    {
      id: 'title',
      accessorKey: 'title',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Title' />,
      cell: ({ row }) => <span className='font-medium'>{row.original.title}</span>,
      meta: { label: 'Title', placeholder: 'Search blog cards…', variant: 'text' },
      enableColumnFilter: true
    },
    {
      id: 'published',
      header: 'Published',
      cell: ({ row }) => {
        const card = row.original;
        return (
          <span className='text-muted-foreground'>
            {card.readingMinutes != null
              ? `${card.readingMinutes} min read`
              : ((card.displayDate ?? card.publishedAt)?.slice(0, 10) ?? '—')}
          </span>
        );
      }
    },
    {
      id: 'actions',
      enableHiding: false,
      cell: ({ row }) => (
        <BlogEntryActions
          section='blog'
          entry={row.original}
          position={row.index}
          total={cards.length}
          isMoving={moving}
          onMove={(direction) => onMove(row.index, direction)}
          onEdit={() => onEdit(row.original)}
        />
      )
    }
  ];
}

function BlogCardsTable(props: BlogCardsTableProps) {
  const { cards } = props;
  const { table } = useDataTable({
    data: cards,
    columns: blogCardColumns(props),
    pageCount: Math.max(1, Math.ceil(cards.length / 20)),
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

function BlogCardEditor({ card, onClose }: { card: BlogCard | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const fieldId = useId();
  const savedTopic = useRef(card?.topic ?? '');
  const [draft, setDraft] = useState<Omit<BlogCardInput, 'readingMinutes'>>(() => ({
    id: card?.id,
    eyebrow: card?.eyebrow ?? '',
    topic: card?.topic ?? '',
    title: card?.title ?? '',
    summary: card?.summary ?? '',
    coverImageKey: card?.coverImageKey ?? null,
    date: dateValue(card),
    sections: card?.sections ?? [],
    subpage: card?.subpage
  }));
  const [footerMode, setFooterMode] = useState<'date' | 'reading-time'>(() =>
    card && (card.readingMinutes != null || !dateValue(card)) ? 'reading-time' : 'date'
  );
  const [minutes, setMinutes] = useState(() =>
    String(card?.readingMinutes ?? (card && !dateValue(card) ? card.readTime : ''))
  );
  const [cover, selectCover] = useCoverSelection();
  const imageFile = cover?.file;
  const uploadedImage = useRef<{ file: File; key: string } | null>(null);
  const submitting = useRef(false);
  const [uploading, setUploading] = useState(false);
  const image = cover?.previewUrl || (draft.coverImageKey ? card?.coverImageUrl : null);

  const save = useMutation({
    mutationFn: async (input: BlogCardInput) => {
      if (!imageFile) return saveBlogCard(input);
      const key =
        uploadedImage.current?.file === imageFile
          ? uploadedImage.current.key
          : await uploadBlogFile(imageFile);
      uploadedImage.current = { file: imageFile, key };
      return saveBlogCard({ ...input, coverImageKey: key });
    },
    onSuccess: (savedCard) => {
      savedTopic.current = savedCard.topic ?? '';
      queryClient.setQueryData(blogCardsOptions.queryKey, (cards) => {
        const current = cards ?? [];
        return current.some((item) => item.id === savedCard.id)
          ? current.map((item) => (item.id === savedCard.id ? savedCard : item))
          : [...current, savedCard];
      });
      void queryClient.invalidateQueries({ queryKey: blogCardsOptions.queryKey });
      setDraft((current) => ({
        ...current,
        id: savedCard.id,
        coverImageKey: savedCard.coverImageKey,
        subpage: savedCard.subpage ?? current.subpage
      }));
      toast.success('Blog card saved');
    },
    onSettled: () => {
      submitting.current = false;
    }
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || uploading) return;
    if ((draft.subpage?.html.length ?? 0) > 60000)
      return toast.error('Shorten the formatted article before saving.');
    const readingMinutes = footerMode === 'reading-time' ? Number(minutes) : null;
    if (
      readingMinutes != null &&
      (!Number.isInteger(readingMinutes) || readingMinutes < 1 || readingMinutes > 2_147_483_647)
    ) {
      toast.error('Enter a valid whole number of minutes');
      return;
    }
    submitting.current = true;
    const topic = draft.topic?.trim() ?? '';
    save.mutate({
      ...draft,
      topic: topic === savedTopic.current ? undefined : topic || null,
      readingMinutes
    });
  }

  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between gap-3'>
        <CardTitle>{draft.id ? 'Edit blog card' : 'Add blog card'}</CardTitle>
        <Button type='button' variant='outline' onClick={onClose}>
          Back to blog cards
        </Button>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit}>
          <fieldset disabled={save.isPending} className='space-y-6'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div className='space-y-2 sm:col-span-2'>
                <div className={labelClass}>
                  <label htmlFor={`${fieldId}-image`}>Image</label>
                  <Input
                    id={`${fieldId}-image`}
                    type='file'
                    accept='image/jpeg,image/png,image/webp,image/avif,image/gif'
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      if (file) selectCover(file);
                      event.currentTarget.value = '';
                    }}
                  />
                </div>
                {image && <BlogCoverImage src={image} />}
                {(imageFile || draft.coverImageKey) && (
                  <Button
                    type='button'
                    size='sm'
                    variant='outline'
                    onClick={() => {
                      selectCover(null);
                      setDraft((current) => ({ ...current, coverImageKey: null }));
                    }}
                  >
                    Remove image
                  </Button>
                )}
              </div>
              <div className={labelClass}>
                <label htmlFor={`${fieldId}-eyebrow`}>Eyebrow</label>
                <Input
                  id={`${fieldId}-eyebrow`}
                  maxLength={100}
                  value={draft.eyebrow ?? ''}
                  placeholder='Category articles'
                  onChange={(event) => setDraft({ ...draft, eyebrow: event.target.value })}
                />
              </div>
              <div className={labelClass}>
                <label htmlFor={`${fieldId}-topic`}>Topic</label>
                <Input
                  id={`${fieldId}-topic`}
                  maxLength={100}
                  value={draft.topic ?? ''}
                  placeholder='Enter a topic'
                  onChange={(event) => setDraft({ ...draft, topic: event.target.value })}
                />
              </div>
              <div className={`${labelClass} sm:col-span-2`}>
                <label htmlFor={`${fieldId}-title`}>Title</label>
                <Input
                  id={`${fieldId}-title`}
                  required
                  maxLength={180}
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                />
              </div>
              <div className={`${labelClass} sm:col-span-2`}>
                <label htmlFor='blog-card-description'>Description</label>
                <Textarea
                  id='blog-card-description'
                  required
                  maxLength={500}
                  value={draft.summary}
                  onChange={(event) => setDraft({ ...draft, summary: event.target.value })}
                />
              </div>
              <div className={labelClass}>
                <label htmlFor='blog-card-footer'>Card footer</label>
                <Select
                  value={footerMode}
                  disabled={save.isPending}
                  onValueChange={(value) => {
                    if (value == null) return;
                    setFooterMode(value);
                    if (value === 'date')
                      setDraft((current) =>
                        current.date ? current : { ...current, date: dateValue(null) }
                      );
                  }}
                >
                  <SelectTrigger id='blog-card-footer' className='w-full'>
                    <SelectValue>{footerMode === 'date' ? 'Date' : 'Reading time'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value='date'>Date</SelectItem>
                    <SelectItem value='reading-time'>Reading time</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {footerMode === 'date' ? (
                <BlogDatePicker
                  value={draft.date}
                  disabled={save.isPending}
                  onChange={(date) => setDraft({ ...draft, date })}
                />
              ) : (
                <div className={labelClass}>
                  <label htmlFor={`${fieldId}-minutes`}>Reading time (minutes)</label>
                  <Input
                    id={`${fieldId}-minutes`}
                    inputMode='numeric'
                    pattern='[0-9]+'
                    maxLength={10}
                    required
                    value={minutes}
                    placeholder='e.g. 8'
                    onChange={(event) => setMinutes(event.target.value)}
                  />
                </div>
              )}
            </div>

            <SubpageEditor
              value={draft.subpage}
              sections={draft.sections}
              disabled={save.isPending}
              onChange={(subpage) => setDraft((current) => ({ ...current, subpage }))}
              onBusyChange={setUploading}
            />

            {save.isError && (
              <p role='alert' className='text-sm text-destructive'>
                The blog card could not be saved. Check the fields and try again.
              </p>
            )}
            <div className='flex flex-wrap gap-2'>
              <Button type='submit' disabled={uploading}>
                {save.isPending ? 'Saving…' : draft.id ? 'Save' : 'Create'}
              </Button>
              <Button type='button' variant='outline' onClick={onClose}>
                Cancel
              </Button>
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}
