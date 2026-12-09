import { BadRequestException } from '@nestjs/common';
import sanitizeHtml from 'sanitize-html';
import type { BlogSubpage } from './blog-editions.js';

const alignment = { 'text-align': [/^(?:left|center|right|justify)$/] };
const color = /^(?:#[a-f\d]{3,8}|rgba?\([\d.,%\s]+\)|[a-z]{3,20})$/i;
const mediaStyles = {
  'margin-left': [/^\d{1,4}px$/],
  position: [/^relative$/],
  'z-index': [/^1$/],
  transform: [/^translate\(-?\d{1,4}px,\s*-?\d{1,4}px\)$/],
};

function isEditorMedia(tag: string, address: string, cloud: string | undefined) {
  const url = URL.parse(address);
  const [, account, resourceType, delivery, ...path] = url?.pathname.split('/') ?? [];
  if (/^v\d+$/.test(path[0])) path.shift();
  return url?.origin === 'https://res.cloudinary.com' && !url.username && !url.password
    && account === cloud && resourceType === (tag === 'img' ? 'image' : 'video') && delivery === 'upload'
    && path.length === 2 && path[0] === 'shiva-blog-attachments' && /^[\w-]+(?:\.[\w]+)?$/.test(path[1]);
}

export function sanitizeBlogSubpage(subpage: BlogSubpage, cloud: string | undefined, previous?: BlogSubpage | null): BlogSubpage {
  const savedMedia = new Set<string>();
  if (previous) {
    sanitizeHtml(previous.html, {
      allowedTags: ['img', 'video'],
      exclusiveFilter: ({ tag, attribs }) => {
        if (attribs.src) savedMedia.add(tag + ' ' + attribs.src);
        return false;
      },
      allowedAttributes: { img: ['src'], video: ['src'] },
    });
  }
  return {
    paperSize: subpage.paperSize,
    html: sanitizeHtml(subpage.html, {
      allowedTags: [
        'p', 'br', 'h1', 'h2', 'h3', 'h4', 'strong', 'em', 'u', 's', 'span', 'a',
        'ol', 'ul', 'li', 'blockquote', 'code', 'pre', 'hr', 'img', 'video',
      ],
      allowedAttributes: {
        p: ['style'], h1: ['style'], h2: ['style'], h3: ['style'], h4: ['style'],
        ol: ['start'], a: ['href', 'rel'], img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'style'],
        video: ['src', 'aria-label', 'controls', 'preload', 'playsinline', 'width', 'height', 'style'],
        span: ['style'],
      },
      allowedStyles: {
        p: alignment, h1: alignment, h2: alignment, h3: alignment, h4: alignment,
        span: {
          color: [color],
          'background-color': [color],
          'font-size': [/^(?:[1-9]|[1-8]\d|9[0-6])(?:\.\d{1,2})?(?:px|pt)$/],
          'font-family': [/^['"]?(?:Arial|Georgia|Verdana|Times New Roman|Courier New|Aptos|Calibri)['"]?(?:,\s*(?:serif|sans-serif|monospace))?$/i],
          'line-height': [/^(?:1\.25|1\.5|1\.75|2)$/],
        },
        img: mediaStyles,
        video: mediaStyles,
      },
      allowedSchemes: ['http', 'https', 'mailto', 'tel'],
      allowedSchemesByTag: { img: ['https'], video: ['https'] },
      allowProtocolRelative: false,
      transformTags: {
        a: (_tag, attributes) => ({ tagName: 'a', attribs: { href: attributes.href ?? '', rel: 'noopener noreferrer' } }),
        img: (_tag, attributes) => ({ tagName: 'img', attribs: { ...attributes, loading: 'lazy' } }),
        video: (_tag, attributes) => ({
          tagName: 'video',
          attribs: {
            src: attributes.src ?? '',
            'aria-label': attributes['aria-label'] ?? '',
            controls: '',
            preload: 'metadata',
            playsinline: '',
            ...(attributes.width ? { width: attributes.width } : {}),
            ...(attributes.height ? { height: attributes.height } : {}),
            ...(attributes.style ? { style: attributes.style } : {}),
          },
        }),
      },
      exclusiveFilter: ({ tag, attribs }) => {
        if (tag !== 'img' && tag !== 'video') return false;
        const src = attribs.src ?? '';
        if (!/^https:\/\//i.test(src)) return true;
        if (!isEditorMedia(tag, src, cloud) && !savedMedia.has(tag + ' ' + src)) {
          throw new BadRequestException('Upload new images and videos through the blog editor');
        }
        return false;
      },
    }),
  };
}
