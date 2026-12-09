import { useEffect, useState } from 'react';

export function useCoverSelection() {
  const [cover, setCover] = useState<{ file: File; previewUrl: string } | null>(null);

  useEffect(() => {
    return () => {
      if (cover) URL.revokeObjectURL(cover.previewUrl);
    };
  }, [cover]);

  function selectCover(file: File | null) {
    setCover(file ? { file, previewUrl: URL.createObjectURL(file) } : null);
  }

  return [cover, selectCover] as const;
}
