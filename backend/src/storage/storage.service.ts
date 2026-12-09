import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

const BLOG_ATTACHMENTS = 'shiva-blog-attachments';
const UPLOAD_FOLDERS = new Set(['shiva-catalog', 'shiva-blog', 'shiva-categories', 'shiva-testimonials', BLOG_ATTACHMENTS]);
const BLOG_FILE_EXTENSIONS = /^(?:pdf|docx?|xlsx?|pptx?|odt|ods|odp|txt|csv|rtf|zip)$/;
export const CATEGORY_IMAGE_KEY = /^shiva-categories\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;
export const TESTIMONIAL_IMAGE_KEY = /^shiva-testimonials\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;

@Injectable()
export class StorageService {
  constructor(private readonly config: ConfigService) {
    cloudinary.config({
      cloud_name: this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.getOrThrow<string>('CLOUDINARY_API_KEY'),
      api_secret: this.config.getOrThrow<string>('CLOUDINARY_API_SECRET')
    });
  }

  /** Signs direct Cloudinary uploads. Assigned public IDs work in both folder modes. */
  getUploadSignature(folder = 'shiva-catalog', extension?: string) {
    if (!UPLOAD_FOLDERS.has(folder)) throw new BadRequestException('Unsupported upload folder');
    if (extension != null && (folder !== BLOG_ATTACHMENTS || !BLOG_FILE_EXTENSIONS.test(extension))) {
      throw new BadRequestException('Unsupported attachment type');
    }
    const { api_key, cloud_name, api_secret } = cloudinary.config();
    const timestamp = Math.round(Date.now() / 1000);
    const publicId = folder === 'shiva-catalog' ? undefined : `${folder}/${randomUUID()}${extension ? `.${extension}` : ''}`;
    const params = publicId ? { timestamp, public_id: publicId } : { timestamp, folder };
    const signature = cloudinary.utils.api_sign_request(params, api_secret!);

    return {
      timestamp,
      folder,
      publicId,
      signature,
      apiKey: api_key!,
      cloudName: cloud_name!
    };
  }

  /** Builds a permanent Cloudinary delivery URL for a stored public ID.
   * Never signed/expiring — Cloudinary delivery is public by default. */
  getServingUrl(key: string): string {
    return cloudinary.url(key, { secure: true, quality: 'auto', fetch_format: 'auto' });
  }
}
