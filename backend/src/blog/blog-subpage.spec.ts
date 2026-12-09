import { describe, expect, it } from 'vitest';
import { sanitizeBlogSubpage } from './blog-subpage.js';

describe('sanitizeBlogSubpage', () => {
  it('preserves supported formatting, media and paper size', () => {
    const result = sanitizeBlogSubpage({
      paperSize: 'wide',
      html: '<h1 style="text-align: center">Field notes</h1><p><strong>Text</strong> <span style="font-size: 24px; color: #831234">color</span> <a href="/contact">Contact</a></p>'
        + '<img src="https://res.cloudinary.com/test/image/upload/v1/shiva-blog-attachments/photo.webp" alt="Field" width="480" style="position:relative;z-index:1;transform:translate(120px,-20px)"><video src="https://res.cloudinary.com/test/video/upload/v1/shiva-blog-attachments/video.mp4" aria-label="Demo" width="640" style="margin-left:40px"></video>',
    }, 'test');
    expect(result.paperSize).toBe('wide');
    expect(result.html).toContain('<h1 style="text-align:center">');
    expect(result.html).toContain('<strong>Text</strong>');
    expect(result.html).toContain('font-size:24px;color:#831234');
    expect(result.html).toContain('href="/contact"');
    expect(result.html).toContain('loading="lazy"');
    expect(result.html).toContain('width="480"');
    expect(result.html).toContain('width="640"');
    expect(result.html).toContain('transform:translate(120px,-20px)');
    expect(result.html).toContain('position:relative');
    expect(result.html).toContain('margin-left:40px');
    expect(result.html).toContain('controls');
    expect(result.html).toContain('aria-label="Demo"');
  });

  it('filters unsupported tags, CSS and media addresses', () => {
    const { html } = sanitizeBlogSubpage({
      paperSize: 'standard',
      html: '<p style="position: fixed" data-test="extra">Keep this</p><iframe src="https://example.com"></iframe>'
        + '<img src="//example.com/photo.png"><video src="http://example.com/video.mp4"></video>',
    }, 'test');
    expect(html).toBe('<p>Keep this</p>');
  });

  it('restricts new media to the configured account and preserves media already saved in this document', () => {
    const previous = { paperSize: 'wide' as const, html: '<img src="https://archive.example/old.jpg">' };
    expect(sanitizeBlogSubpage(previous, 'test', previous).html).toContain('old.jpg');
    for (const src of ['https://archive.example/new.jpg', 'https://res.cloudinary.com/other/image/upload/shiva-blog-attachments/p.jpg',
      'https://res.cloudinary.com/test/image/upload/shiva-catalog/p.jpg']) {
      expect(() => sanitizeBlogSubpage({ ...previous, html: '<img src="' + src + '">' }, 'test', previous)).toThrow('blog editor');
    }
  });
});
