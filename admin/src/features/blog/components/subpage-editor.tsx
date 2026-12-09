'use client';

import {
  useEffect,
  useId,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import {
  EditorContent,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  useEditorState,
  type Editor,
  type NodeViewProps
} from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Image as ImageExtension } from '@tiptap/extension-image';
import { TextAlign } from '@tiptap/extension-text-align';
import { TextStyleKit } from '@tiptap/extension-text-style';
import Image from 'next/image';
import {
  IconAlignCenter,
  IconAlignJustified,
  IconAlignLeft,
  IconAlignRight,
  IconArrowsMove,
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBold,
  IconItalic,
  IconList,
  IconListNumbers,
  IconMinus,
  IconQuote,
  IconStrikethrough,
  IconUnderline
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { articleMediaAccept, uploadArticleMedia } from '@/lib/upload';
import type { BlogContentEntry, BlogSubpage } from '../api/types';
import styles from './subpage-editor.module.css';

const resizeAttributes = {
  width: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('width'),
    renderHTML: (attributes: { width?: string | null }) =>
      attributes.width ? { width: attributes.width } : {}
  },
  height: {
    default: null,
    parseHTML: (element: HTMLElement) => element.getAttribute('height'),
    renderHTML: (attributes: { height?: string | null }) =>
      attributes.height ? { height: attributes.height } : {}
  }
};

type MediaPosition = { x: number; y: number };

function parseMediaPosition(value: unknown): MediaPosition {
  const match = /^(-?\d{1,4}),(-?\d{1,4})$/.exec(String(value ?? ''));
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 };
}

function positionValue({ x, y }: MediaPosition) {
  return x || y ? `${x},${y}` : null;
}

const mediaPositionAttributes = {
  position: {
    default: null,
    parseHTML: (element: HTMLElement) => {
      const translated = /^translate\((-?\d{1,4})px,\s*(-?\d{1,4})px\)$/.exec(
        element.style.transform
      );
      if (translated) return `${translated[1]},${translated[2]}`;
      const marginLeft = /^(\d{1,4})px$/.exec(element.style.marginLeft);
      return marginLeft ? `${marginLeft[1]},0` : null;
    },
    renderHTML: (attributes: { position?: string | null }) => {
      const { x, y } = parseMediaPosition(attributes.position);
      return x || y
        ? { style: `position:relative;z-index:1;transform:translate(${x}px,${y}px)` }
        : {};
    }
  }
};

function mediaContainerMetrics(container: HTMLElement) {
  const styles = window.getComputedStyle(container);
  const paddingLeft = Number.parseFloat(styles.paddingLeft) || 0;
  const paddingRight = Number.parseFloat(styles.paddingRight) || 0;
  const bounds = container.getBoundingClientRect();
  return {
    left: bounds.left + container.clientLeft + paddingLeft,
    width: Math.max(96, container.clientWidth - paddingLeft - paddingRight)
  };
}

function ResizableMediaNode({ node, selected, updateAttributes }: NodeViewProps) {
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);
  const [previewPosition, setPreviewPosition] = useState<MediaPosition | null>(null);
  const isImage = node.type.name === 'image';
  const width = previewWidth ?? (node.attrs.width ? Number(node.attrs.width) : null);
  const position = previewPosition ?? parseMediaPosition(node.attrs.position);

  function startResize(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const frame = event.currentTarget.parentElement;
    if (!frame) return;
    const bounds = frame.getBoundingClientRect();
    const startX = event.clientX;
    const startWidth = bounds.width;
    const maximum = frame.parentElement
      ? Math.max(120, mediaContainerMetrics(frame.parentElement).width)
      : window.innerWidth;
    let nextWidth = startWidth;

    const resize = (move: PointerEvent) => {
      nextWidth = Math.round(Math.min(maximum, Math.max(96, startWidth + move.clientX - startX)));
      setPreviewWidth(nextWidth);
    };
    const finish = () => {
      updateAttributes({ width: String(nextWidth), height: null });
      setPreviewWidth(null);
      window.removeEventListener('pointermove', resize);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
    window.addEventListener('pointermove', resize);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }

  function startMove(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const frame = event.currentTarget.parentElement;
    const container = frame?.parentElement;
    if (!frame || !container) return;
    const bounds = frame.getBoundingClientRect();
    const containerMetrics = mediaContainerMetrics(container);
    const containerBounds = container.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const minimumX = Math.ceil(position.x + containerMetrics.left - bounds.left);
    const maximumX = Math.floor(
      position.x + containerMetrics.left + containerMetrics.width - bounds.right
    );
    const minimumY = Math.ceil(position.y + containerBounds.top - bounds.top);
    const maximumY = Math.floor(position.y + containerBounds.bottom - bounds.bottom);
    let nextPosition = position;

    const move = (pointer: PointerEvent) => {
      nextPosition = {
        x: Math.round(
          Math.min(maximumX, Math.max(minimumX, position.x + pointer.clientX - startX))
        ),
        y: Math.round(Math.min(maximumY, Math.max(minimumY, position.y + pointer.clientY - startY)))
      };
      setPreviewPosition(nextPosition);
    };
    const finish = () => {
      updateAttributes({ position: positionValue(nextPosition) });
      setPreviewPosition(null);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }

  return (
    <NodeViewWrapper
      className={styles.mediaNode}
      data-selected={selected || undefined}
      data-dragging={previewPosition ? true : undefined}
      style={{
        width: width ? `${width}px` : undefined,
        transform:
          position.x || position.y ? `translate(${position.x}px, ${position.y}px)` : undefined,
        zIndex: position.x || position.y ? 1 : undefined
      }}
      contentEditable={false}
    >
      {isImage ? (
        <Image
          src={node.attrs.src}
          alt={node.attrs.alt ?? ''}
          title={node.attrs.title ?? undefined}
          width={width || 1200}
          height={Number(node.attrs.height) || 800}
          sizes='(max-width: 800px) 100vw, 800px'
          unoptimized={!node.attrs.src?.startsWith('https://res.cloudinary.com/')}
        />
      ) : (
        // The rich text format stores the video source and label, with no caption track source.
        // oxlint-disable-next-line jsx-a11y/media-has-caption
        <video
          src={node.attrs.src}
          aria-label={node.attrs['aria-label'] ?? 'Article video'}
          controls
          preload='metadata'
          playsInline
        />
      )}
      <button
        type='button'
        className={styles.moveHandle}
        aria-label={`Move ${isImage ? 'image' : 'video'} anywhere on the page`}
        title='Drag anywhere, including over text'
        onPointerDown={startMove}
      >
        <IconArrowsMove size={14} stroke={2.5} />
      </button>
      <button
        type='button'
        className={styles.resizeHandle}
        aria-label={`Resize ${isImage ? 'image' : 'video'}`}
        title='Drag to resize'
        onPointerDown={startResize}
      />
    </NodeViewWrapper>
  );
}

const ResizableImage = ImageExtension.extend({
  addAttributes() {
    return { ...this.parent?.(), ...resizeAttributes, ...mediaPositionAttributes };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableMediaNode);
  }
});

const ArticleVideo = Node.create({
  name: 'articleVideo',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      'aria-label': { default: null },
      ...resizeAttributes,
      ...mediaPositionAttributes
    };
  },
  parseHTML() {
    return [{ tag: 'video[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['video', { ...HTMLAttributes, controls: '', preload: 'metadata', playsinline: '' }];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableMediaNode);
  }
});

const extensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
    link: { openOnClick: false, defaultProtocol: 'https' }
  }),
  TextStyleKit,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  ResizableImage.configure({ allowBase64: false }),
  ArticleVideo
];

const paragraphStyles = [
  { value: '', label: 'Paragraph (P)' },
  { value: '1', label: 'Heading (H1)' },
  { value: '2', label: 'Subheading (H2)' },
  { value: '3', label: 'Small heading (H3)' }
];
const fontOptions = [
  { value: '', label: 'Default font' },
  ...['Arial', 'Georgia', 'Verdana', 'Times New Roman', 'Courier New'].map((font) => ({
    value: font,
    label: font
  }))
];
const sizeOptions = [
  { value: '', label: 'Size' },
  ...[10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 52, 56, 60, 64].map(
    (size) => ({ value: `${size}px`, label: `${size} px` })
  )
];
const spacingOptions = [
  { value: '', label: 'Line spacing' },
  ...['1.25', '1.5', '1.75', '2'].map((height) => ({ value: height, label: height }))
];
const paperOptions = [
  { value: 'compact', label: 'Compact' },
  { value: 'standard', label: 'Standard' },
  { value: 'wide', label: 'Wide' }
] as const;
const alignment = [
  { value: 'left', Icon: IconAlignLeft },
  { value: 'center', Icon: IconAlignCenter },
  { value: 'right', Icon: IconAlignRight },
  { value: 'justify', Icon: IconAlignJustified }
] as const;
type InsertKind = 'link' | keyof typeof articleMediaAccept;

function escapeHtml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function legacyDocument(sections: readonly BlogContentEntry[]): BlogSubpage {
  return {
    paperSize: 'standard',
    html: sections
      .map(
        ({ title, body }) =>
          `<h2>${escapeHtml(title)}</h2>${body
            .split(/\r?\n\s*\r?\n/)
            .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g, '<br>')}</p>`)
            .join('')}`
      )
      .join('')
  };
}

type SubpageEditorProps = {
  value?: BlogSubpage | null;
  sections: readonly BlogContentEntry[];
  disabled: boolean;
  onChange: (document: BlogSubpage) => void;
  onBusyChange: (busy: boolean) => void;
};

export function SubpageEditor({
  value,
  sections,
  disabled,
  onChange,
  onBusyChange
}: SubpageEditorProps) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const heading = useId();
  const panel = useId();

  return (
    <section className='space-y-4 border-t pt-5' aria-labelledby={heading}>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h2 id={heading} className='font-semibold'>
          Sub page
        </h2>
        <Button
          type='button'
          variant='outline'
          size='sm'
          disabled={disabled || uploading}
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide editor' : value || sections.length ? 'Edit content' : 'Add'}
        </Button>
      </div>
      <div id={panel} hidden={!open}>
        {open && (
          <DocumentEditor
            value={value ?? legacyDocument(sections)}
            disabled={disabled}
            onChange={onChange}
            onBusyChange={(busy) => {
              setUploading(busy);
              onBusyChange(busy);
            }}
          />
        )}
      </div>
    </section>
  );
}

function DocumentEditor({
  value,
  disabled,
  onChange,
  onBusyChange
}: {
  value: BlogSubpage;
  disabled: boolean;
  onChange: SubpageEditorProps['onChange'];
  onBusyChange: SubpageEditorProps['onBusyChange'];
}) {
  const editor = useEditor({
    extensions,
    content: value.html,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: styles.document,
        'aria-label': 'Article content',
        role: 'textbox',
        'aria-multiline': 'true'
      }
    },
    onUpdate: ({ editor }) => onChange({ ...value, html: editor.isEmpty ? '' : editor.getHTML() })
  });
  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);
  if (!editor) return null;

  return (
    <div className='overflow-hidden rounded-lg border bg-muted/25'>
      <DocumentToolbar editor={editor} disabled={disabled} onBusyChange={onBusyChange} />
      <div className='flex items-center gap-2 border-b p-2 text-sm'>
        <span>Paper size</span>
        <EditorSelect
          label='Paper size'
          options={paperOptions}
          value={value.paperSize}
          disabled={disabled}
          onChange={(paperSize) =>
            onChange({ html: editor.isEmpty ? '' : editor.getHTML(), paperSize })
          }
        />
      </div>
      <div className={styles.workspace} data-paper={value.paperSize}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

function Tool({
  label,
  active,
  onClick,
  children
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type='button'
      variant={active ? 'secondary' : 'ghost'}
      size='sm'
      aria-label={label}
      aria-pressed={active}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function EditorSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled: boolean;
}) {
  return (
    <Select
      value={value}
      items={options}
      disabled={disabled}
      onValueChange={(next) => {
        if (next === null) return;
        onChange(next);
      }}
    >
      <SelectTrigger size='sm' aria-label={label} className='max-w-36'>
        <SelectValue>
          {options.find((option) => option.value === value)?.label ?? value}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        className={styles.selectMenu}
        align='start'
        alignItemWithTrigger={false}
        scrollArrows={false}
      >
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DocumentToolbar({
  editor,
  disabled,
  onBusyChange
}: {
  editor: Editor;
  disabled: boolean;
  onBusyChange: SubpageEditorProps['onBusyChange'];
}) {
  const [insert, setInsert] = useState<InsertKind | null>(null);
  const [uploading, setUploading] = useState(false);
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      bullets: editor.isActive('bulletList'),
      numbering: editor.isActive('orderedList'),
      quote: editor.isActive('blockquote'),
      align: alignment.find(({ value }) => editor.isActive({ textAlign: value }))?.value ?? 'left',
      heading: ([1, 2, 3, 4] as const).find((level) => editor.isActive('heading', { level })) ?? '',
      textStyle: editor.getAttributes('textStyle')
    })
  });

  return (
    <>
      <div
        className='flex flex-wrap items-center gap-1 border-b p-2'
        role='group'
        aria-label='Article formatting'
      >
        <Tool label='Undo' onClick={() => editor.chain().focus().undo().run()}>
          <IconArrowBackUp />
        </Tool>
        <Tool label='Redo' onClick={() => editor.chain().focus().redo().run()}>
          <IconArrowForwardUp />
        </Tool>
        <EditorSelect
          disabled={disabled}
          label='Paragraph style'
          options={paragraphStyles}
          value={String(state?.heading ?? '')}
          onChange={(level) => {
            const command = editor.chain();
            if (level === '1' || level === '2' || level === '3' || level === '4')
              command.setHeading({ level: Number(level) as 1 | 2 | 3 | 4 }).run();
            else command.setParagraph().run();
          }}
        />
        <EditorSelect
          disabled={disabled}
          label='Font'
          options={fontOptions}
          value={state?.textStyle.fontFamily ?? ''}
          onChange={(font) => {
            const command = editor.chain();
            (font ? command.setFontFamily(font) : command.unsetFontFamily()).run();
          }}
        />
        <EditorSelect
          disabled={disabled}
          label='Text size'
          options={sizeOptions}
          value={state?.textStyle.fontSize ?? ''}
          onChange={(size) => {
            const command = editor.chain();
            (size ? command.setFontSize(size) : command.unsetFontSize()).run();
          }}
        />
        <EditorSelect
          disabled={disabled}
          label='Line spacing'
          options={spacingOptions}
          value={state?.textStyle.lineHeight ?? ''}
          onChange={(height) => {
            const command = editor.chain();
            (height ? command.setLineHeight(height) : command.unsetLineHeight()).run();
          }}
        />
        <Tool
          label='Bold'
          active={state?.bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <IconBold />
        </Tool>
        <Tool
          label='Italic'
          active={state?.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <IconItalic />
        </Tool>
        <Tool
          label='Underline'
          active={state?.underline}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <IconUnderline />
        </Tool>
        <Tool
          label='Strikethrough'
          active={state?.strike}
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <IconStrikethrough />
        </Tool>
        <label className={styles.color}>
          Text
          <input
            type='color'
            aria-label='Text color'
            defaultValue='#242822'
            onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
          />
        </label>
        <label className={styles.color}>
          Highlight
          <input
            type='color'
            aria-label='Highlight color'
            defaultValue='#ffe69c'
            onChange={(event) =>
              editor.chain().focus().setBackgroundColor(event.target.value).run()
            }
          />
        </label>
        {alignment.map(({ value, Icon }) => (
          <Tool
            key={value}
            label={`Align ${value}`}
            active={state?.align === value}
            onClick={() => editor.chain().focus().setTextAlign(value).run()}
          >
            <Icon />
          </Tool>
        ))}
        <Tool
          label='Bulleted list'
          active={state?.bullets}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <IconList />
        </Tool>
        <Tool
          label='Numbered list'
          active={state?.numbering}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <IconListNumbers />
        </Tool>
        <Tool
          label='Quote'
          active={state?.quote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <IconQuote />
        </Tool>
        <Tool label='Divider' onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <IconMinus />
        </Tool>
        <Tool
          label='Clear formatting'
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        >
          Clear
        </Tool>
        {(['link', 'image', 'video', 'file'] as const).map((kind) => (
          <Button
            key={kind}
            type='button'
            size='sm'
            variant='outline'
            disabled={uploading}
            aria-expanded={insert === kind}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setInsert(insert === kind ? null : kind)}
          >
            {kind[0].toUpperCase() + kind.slice(1)}
          </Button>
        ))}
      </div>
      {insert && (
        <InsertPanel
          key={insert}
          editor={editor}
          kind={insert}
          close={() => setInsert(null)}
          onBusyChange={(busy) => {
            setUploading(busy);
            onBusyChange(busy);
          }}
        />
      )}
    </>
  );
}

function InsertPanel({
  editor,
  kind,
  close,
  onBusyChange
}: {
  editor: Editor;
  kind: InsertKind;
  close: () => void;
  onBusyChange: SubpageEditorProps['onBusyChange'];
}) {
  const fieldId = useId();
  const [url, setUrl] = useState(() =>
    kind === 'link' ? ((editor.getAttributes('link').href as string | undefined) ?? '') : ''
  );
  const [label, setLabel] = useState('');
  const [uploadedName, setUploadedName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const isMedia = kind === 'image' || kind === 'video';

  function apply() {
    const address = url.trim();
    if (isMedia && !uploadedName) return;
    const valid =
      kind === 'link'
        ? /^(?:https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(address)
        : /^https:\/\//i.test(address);
    if (!valid)
      return setError(
        kind === 'link' ? 'Enter a valid link address.' : 'Enter an HTTPS address or upload a file.'
      );
    const text = label.trim();
    const chain = editor.chain().focus();
    if (kind === 'image' || kind === 'video') {
      const media =
        kind === 'image'
          ? { type: 'image', attrs: { src: address, alt: text } }
          : {
              type: 'articleVideo',
              attrs: { src: address, 'aria-label': text || 'Article video' }
            };
      chain.insertContent([media, { type: 'paragraph' }]).run();
    } else if (
      kind === 'link' &&
      !text &&
      (!editor.state.selection.empty || editor.isActive('link'))
    ) {
      chain.extendMarkRange('link').setLink({ href: address }).run();
    } else {
      chain
        .extendMarkRange('link')
        .insertContent({
          type: 'text',
          text: text || address,
          marks: [{ type: 'link', attrs: { href: address } }]
        })
        .run();
    }
    close();
  }

  function insertOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (!uploading) apply();
  }

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || kind === 'link') return;
    setUploading(true);
    onBusyChange(true);
    setError('');
    if (isMedia) {
      setUrl('');
      setUploadedName('');
    }
    try {
      setUrl(await uploadArticleMedia(file, kind));
      setUploadedName(file.name);
      if (kind === 'file') setLabel((current) => current || file.name);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not upload this file.');
    } finally {
      setUploading(false);
      onBusyChange(false);
    }
  }

  return (
    <div className='grid gap-3 border-b bg-background p-3 sm:grid-cols-2'>
      {!isMedia && (
        <div className='grid gap-1 text-sm'>
          <label htmlFor={`${fieldId}-url`}>URL</label>
          <Input
            id={`${fieldId}-url`}
            type='text'
            inputMode='url'
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            onKeyDown={insertOnEnter}
            disabled={uploading}
          />
        </div>
      )}
      {isMedia && (
        <div className='grid gap-1 text-sm'>
          <label htmlFor={`${fieldId}-upload`}>Upload {kind}</label>
          <Input
            id={`${fieldId}-upload`}
            type='file'
            accept={articleMediaAccept[kind]}
            onChange={upload}
            disabled={uploading}
            aria-describedby={`${fieldId}-upload-status`}
          />
          <span
            id={`${fieldId}-upload-status`}
            role='status'
            className='break-all text-xs text-muted-foreground'
          >
            {uploadedName
              ? `${uploadedName} · Uploaded to Cloudinary`
              : 'The file uploads to Cloudinary before you insert it.'}
          </span>
        </div>
      )}
      <div className='grid gap-1 text-sm'>
        <label htmlFor={`${fieldId}-label`}>
          {kind === 'image' ? 'Alt text' : kind === 'video' ? 'Video label' : 'Display text'}
        </label>
        <Input
          id={`${fieldId}-label`}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          onKeyDown={insertOnEnter}
        />
      </div>
      {kind === 'file' && (
        <div className='grid gap-1 text-sm'>
          <label htmlFor={`${fieldId}-upload`}>Upload file</label>
          <Input
            id={`${fieldId}-upload`}
            type='file'
            accept={articleMediaAccept.file}
            onChange={upload}
            disabled={uploading}
          />
        </div>
      )}
      <div className='flex flex-wrap items-end gap-2 sm:col-span-2'>
        <Button
          type='button'
          size='sm'
          disabled={uploading || (isMedia && !uploadedName)}
          onClick={apply}
        >
          {uploading ? 'Uploading…' : 'Insert'}
        </Button>
        {kind === 'link' && editor.isActive('link') && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              close();
            }}
          >
            Remove link
          </Button>
        )}
        <Button type='button' size='sm' variant='ghost' disabled={uploading} onClick={close}>
          Cancel
        </Button>
      </div>
      {error && (
        <p role='alert' className='text-sm text-destructive sm:col-span-2'>
          {error}
        </p>
      )}
    </div>
  );
}
