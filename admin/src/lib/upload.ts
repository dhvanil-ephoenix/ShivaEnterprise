import { gql } from 'graphql-request';
import { graphqlClient } from '@/lib/graphql-client';

const REQUEST_UPLOAD_SIGNATURE_MUTATION = gql`
  mutation RequestUploadSignature($folder: String, $extension: String) {
    requestUploadSignature(folder: $folder, extension: $extension) {
      timestamp
      folder
      publicId
      signature
      apiKey
      cloudName
    }
  }
`;

type UploadSignature = {
  timestamp: number;
  folder: string;
  publicId?: string | null;
  signature: string;
  apiKey: string;
  cloudName: string;
};

type UploadedAsset = { public_id: string; secure_url: string };

/** Requests an authorization and sends the bytes directly to Cloudinary. */
async function uploadToFolder(file: File, folder: string, resourceType: 'auto' | 'image' | 'video' | 'raw' = 'auto', extension?: string): Promise<UploadedAsset> {
  const maxMiB = resourceType === 'video' ? 100 : 10;
  if (!file.size || file.size > maxMiB * 1024 * 1024) {
    throw new Error('Choose a non-empty file up to ' + maxMiB + ' MB');
  }
  const data = await graphqlClient.request<{ requestUploadSignature: UploadSignature }>(
    REQUEST_UPLOAD_SIGNATURE_MUTATION,
    { folder, extension }
  );

  const {
    timestamp,
    folder: signedFolder,
    publicId,
    signature,
    apiKey,
    cloudName
  } = data.requestUploadSignature;

  const form = new FormData();
  form.append('file', file);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  if (publicId) form.append('public_id', publicId);
  else form.append('folder', signedFolder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
    method: 'POST',
    body: form
  });

  if (!res.ok) {
    throw new Error(`Upload failed: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<UploadedAsset>;
}

/** Uploads catalog media using the existing catalog folder. */
export async function uploadFile(file: File): Promise<string> {
  return (await uploadToFolder(file, 'shiva-catalog')).public_id;
}

export async function uploadCategoryImage(file: File): Promise<string> {
  return (await uploadToFolder(file, 'shiva-categories', 'image')).public_id;
}

export const testimonialImageTypes = { 'image/jpeg': [], 'image/png': [], 'image/webp': [], 'image/avif': [] };

export async function uploadTestimonialImage(file: File): Promise<string> {
  if (!Object.hasOwn(testimonialImageTypes, file.type)) throw new Error('Choose a JPEG, PNG, WebP or AVIF image');
  return (await uploadToFolder(file, 'shiva-testimonials', 'image')).public_id;
}

/** Uploads article and topic media into the blog folder. */
export async function uploadBlogFile(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) {
    throw new Error('Choose a JPEG, PNG, WebP, AVIF or GIF image');
  }
  return (await uploadToFolder(file, 'shiva-blog', 'image')).public_id;
}

export const articleMediaAccept = {
  image: 'image/jpeg,image/png,image/webp,image/avif,image/gif',
  video: 'video/mp4,video/webm',
  file: '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.txt,.csv,.rtf,.zip',
} as const;

export async function uploadArticleMedia(file: File, kind: keyof typeof articleMediaAccept): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  const type = kind === 'file' ? `.${extension}` : file.type;
  if (!articleMediaAccept[kind].split(',').includes(type)) throw new Error(`Choose a supported ${kind} file`);
  const asset = await uploadToFolder(file, 'shiva-blog-attachments', kind === 'file' ? 'raw' : kind, kind === 'file' ? extension : undefined);
  return asset.secure_url;
}
