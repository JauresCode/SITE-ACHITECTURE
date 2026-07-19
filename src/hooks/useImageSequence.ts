'use client';

import { useEffect, useRef, useState } from 'react';

interface UseImageSequenceResult {
  images: HTMLImageElement[];
  isLoaded: boolean;
  loadProgress: number;
}

export function useImageSequence(urls: string[]): UseImageSequenceResult {
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const imagesRef = useRef<HTMLImageElement[]>([]);

  useEffect(() => {
    let cancelled = false;
    let loadedCount = 0;
    const images: HTMLImageElement[] = new Array(urls.length);

    setIsLoaded(false);
    setLoadProgress(0);

    urls.forEach((src, index) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      images[index] = img;

      const onSettled = () => {
        if (cancelled) return;
        loadedCount += 1;
        setLoadProgress(loadedCount / urls.length);
        if (loadedCount === urls.length) setIsLoaded(true);
      };

      if (img.complete) {
        onSettled();
      } else {
        img.addEventListener('load', onSettled, { once: true });
        img.addEventListener('error', onSettled, { once: true });
      }
    });

    imagesRef.current = images;

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urls.join('|')]);

  return { images: imagesRef.current, isLoaded, loadProgress };
}
