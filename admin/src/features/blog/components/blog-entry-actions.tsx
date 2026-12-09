'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertModal } from '@/components/modal/alert-modal';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Icons } from '@/components/icons';
import { deleteBlogEntry } from '../api/service';
import { blogTabs, type BlogCard, type EditionEntry, type EditionMedia, type EditionSection } from '../api/types';
import styles from './subpage-editor.module.css';

type EntryProps =
  | { section: 'blog'; entry: BlogCard }
  | { section: EditionSection; entry: EditionEntry };

function MediaPreview({ title, summary, eyebrow, image, meta }: {
  title: string; summary?: string; eyebrow?: string | null; image: string | null; meta?: string | null;
}) {
  return <div className='space-y-2'>
    {image && <>
      {/* Dynamic Cloudinary URLs are uploaded from the editor and are not statically known to Next Image. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt='' className='max-h-56 w-full rounded-lg bg-muted object-contain' />
    </>}
    {eyebrow && <p className='text-xs font-medium text-muted-foreground'>{eyebrow}</p>}
    <h3 className='text-lg font-semibold'>{title}</h3>
    {summary && <p className='whitespace-pre-line'>{summary}</p>}
    {meta && <p className='text-sm text-muted-foreground'>{meta}</p>}
  </div>;
}

function dateOrTime({ readingMinutes, date }: Pick<EditionMedia, 'readingMinutes' | 'date'>) {
  return readingMinutes != null ? `${readingMinutes} min read` : date?.slice(0, 10);
}

function EntryPreview(props: EntryProps) {
  const sections = props.section === 'blog' ? props.entry.sections : props.entry.edition.sections;
  const subpage = props.section === 'blog' ? props.entry.subpage : props.entry.edition.subpage;
  let content;
  if (props.section === 'blog') {
    const card = props.entry;
    const meta = dateOrTime({ date: card.displayDate ?? card.publishedAt, readingMinutes: card.readingMinutes });
    content = <MediaPreview {...card} eyebrow={card.topic || card.eyebrow} image={card.coverImageUrl} meta={meta ?? `${card.readTime} min read`} />;
  } else {
    const { main, detail, category, publisher, sourceUrl } = props.entry.edition;
    content = <>
      <section className='space-y-3'>
        <h2 className='font-medium text-muted-foreground'>Main page card</h2>
        <MediaPreview title={main.title} summary={props.section === 'featured' ? undefined : main.summary}
          image={main.image} eyebrow={props.section === 'featured' ? category : publisher}
          meta={props.section === 'featured' ? null : main.date} />
      </section>
      <section className='space-y-3 border-t pt-4'>
        <h2 className='font-medium text-muted-foreground'>Article subpage</h2>
        <MediaPreview {...detail} image={null} meta={dateOrTime(detail) ?? 'Automatic reading time'} />
        {sourceUrl && <p className='text-sm text-muted-foreground'>Source link · {sourceUrl}</p>}
      </section>
    </>;
  }
  return <div className='min-h-0 space-y-5 overflow-y-auto break-words px-1'>
    {content}
    {(subpage || sections.length > 0) && <section className='space-y-3 border-t pt-4'>
      <h2 className='font-medium text-muted-foreground'>Sub page content</h2>
      {subpage ? <div className={`${styles.document} min-h-0 p-4`} dangerouslySetInnerHTML={{ __html: subpage.html }} /> : <div className='space-y-3'>
        {sections.map((item, index) => <section key={index}>
          <h3 className='font-medium'>{item.title}</h3>
          <p className='mt-1 whitespace-pre-line'>{item.body}</p>
        </section>)}
      </div>}
    </section>}
  </div>;
}

export function BlogEntryActions(props: EntryProps & {
  onEdit: () => void;
  position: number;
  total: number;
  isMoving: boolean;
  onMove: (direction: -1 | 1) => void;
}) {
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const title = props.section === 'blog' ? props.entry.title : props.entry.edition.main.title;
  const sectionName = blogTabs[props.section];
  const remove = useMutation({
    mutationFn: () => deleteBlogEntry(props.section, props.entry.id),
    onSuccess: async () => {
      setConfirmDelete(false);
      toast.success(`Entry removed from ${sectionName}`);
      await queryClient.invalidateQueries({ queryKey: ['blog'] });
    },
    onError: () => toast.error('Could not delete the entry. Please try again.'),
  });
  return <div className='flex items-center justify-end gap-2'>
    <span className='text-xs text-muted-foreground' aria-label={`Position ${props.position + 1} of ${props.total}`}>{props.position + 1} / {props.total}</span>
    <Dialog open={viewOpen} onOpenChange={setViewOpen}>
      <DialogContent className='max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)] sm:max-w-xl'>
        <DialogHeader className='pr-7'>
          <DialogTitle>View {props.section === 'blog' ? 'blog card' : 'article'}</DialogTitle>
          <DialogDescription>{sectionName}</DialogDescription>
        </DialogHeader>
        <EntryPreview {...props} />
      </DialogContent>
    </Dialog>
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger render={<Button type='button' variant='ghost' className='h-8 w-8 p-0' aria-label={`Actions for ${title}`} />}>
        <span className='sr-only'>Open actions menu</span><Icons.ellipsis className='h-4 w-4' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuGroup><DropdownMenuLabel>Actions</DropdownMenuLabel></DropdownMenuGroup>
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => setViewOpen(true)}><Icons.eye className='mr-2 h-4 w-4' />View</DropdownMenuItem>
          <DropdownMenuItem onClick={props.onEdit}><Icons.edit className='mr-2 h-4 w-4' />Edit</DropdownMenuItem>
          <DropdownMenuItem disabled={props.isMoving || props.position === 0} onClick={() => props.onMove(-1)}>Move up</DropdownMenuItem>
          <DropdownMenuItem disabled={props.isMoving || props.position === props.total - 1} onClick={() => props.onMove(1)}>Move down</DropdownMenuItem>
          <DropdownMenuItem variant='destructive' onClick={() => setConfirmDelete(true)}><Icons.trash className='mr-2 h-4 w-4' />Delete</DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    {confirmDelete && <AlertModal isOpen={confirmDelete} title={`Delete “${title}”?`}
      description={`This removes the entry from ${sectionName}. If this is its last placement, the published article will also be deleted.`}
      confirmLabel='Delete entry' loading={remove.isPending}
      onClose={() => { if (!remove.isPending) setConfirmDelete(false); }}
      onConfirm={() => { if (!remove.isPending) remove.mutate(); }} />}
  </div>;
}
