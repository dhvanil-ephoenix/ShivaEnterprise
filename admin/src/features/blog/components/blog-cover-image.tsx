import Image from 'next/image';

export function BlogCoverImage({ src, thumbnail = false }: { src: string; thumbnail?: boolean }) {
  return (
    <Image
      src={src}
      alt=''
      width={thumbnail ? 64 : 320}
      height={thumbnail ? 40 : 180}
      unoptimized={!src.startsWith('https://res.cloudinary.com/')}
      className={
        thumbnail
          ? 'h-10 w-16 rounded-md object-cover'
          : 'aspect-video w-full max-w-xs rounded-lg border object-cover'
      }
    />
  );
}
