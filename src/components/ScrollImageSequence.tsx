'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  type MotionValue,
} from 'framer-motion';
import { useImageSequence } from '@/hooks/useImageSequence';

export interface ScrollTextBlock {
  /** scrollYProgress (0-1) at which the block starts fading in */
  start: number;
  /** scrollYProgress (0-1) at which the block has fully faded out */
  end: number;
  content: React.ReactNode;
  className?: string;
  /** vertical parallax travel in px, default 60 */
  yOffset?: number;
}

interface ScrollImageSequenceProps {
  /** folder under /public holding the frames, e.g. "/sequence-1" */
  folder: string;
  frameCount?: number;
  /** first frame index used to build file names (e.g. 1 for frame-001.jpg) */
  startIndex?: number;
  filePrefix?: string;
  fileExtension?: string;
  padLength?: number;
  /** height of the scroll-driving container, in viewport heights */
  heightVh?: number;
  texts?: ScrollTextBlock[];
  className?: string;
}

export default function ScrollImageSequence({
  folder,
  frameCount = 120,
  startIndex = 0,
  filePrefix = 'frame_',
  fileExtension = 'webp',
  padLength = 3,
  heightVh = 500,
  texts = [],
  className = '',
}: ScrollImageSequenceProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentFrameRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const urls = useMemo(
    () =>
      Array.from({ length: frameCount }, (_, i) => {
        const frameNumber = String(startIndex + i).padStart(padLength, '0');
        return `${folder}/${filePrefix}${frameNumber}.${fileExtension}`;
      }),
    [folder, frameCount, startIndex, filePrefix, fileExtension, padLength]
  );

  const { images, isLoaded } = useImageSequence(urls);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const drawFrame = useCallback(
    (index: number) => {
      const canvas = canvasRef.current;
      const img = images[index];
      if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const imgWidth = img.naturalWidth;
      const imgHeight = img.naturalHeight;

      const canvasRatio = canvasWidth / canvasHeight;
      const imgRatio = imgWidth / imgHeight;

      let sx = 0;
      let sy = 0;
      let sWidth = imgWidth;
      let sHeight = imgHeight;

      if (imgRatio > canvasRatio) {
        // image is wider than the canvas -> crop left/right
        sWidth = imgHeight * canvasRatio;
        sx = (imgWidth - sWidth) / 2;
      } else {
        // image is taller than the canvas -> crop top/bottom
        sHeight = imgWidth / canvasRatio;
        sy = (imgHeight - sHeight) / 2;
      }

      ctx.clearRect(0, 0, canvasWidth, canvasHeight);
      ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, canvasWidth, canvasHeight);
    },
    [images]
  );

  const requestDraw = useCallback(
    (index: number) => {
      currentFrameRef.current = index;
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        drawFrame(currentFrameRef.current);
      });
    },
    [drawFrame]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      drawFrame(currentFrameRef.current);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawFrame]);

  useEffect(() => {
    if (isLoaded) drawFrame(currentFrameRef.current);
  }, [isLoaded, drawFrame]);

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    const frameIndex = Math.min(
      frameCount - 1,
      Math.max(0, Math.floor(progress * (frameCount - 1)))
    );
    requestDraw(frameIndex);
  });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      style={{ height: `${heightVh}vh` }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-black">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">
            Chargement…
          </div>
        )}

        {texts.map((block, i) => (
          <ScrollTextOverlay key={i} progress={scrollYProgress} block={block} />
        ))}
      </div>
    </div>
  );
}

function ScrollTextOverlay({
  progress,
  block,
}: {
  progress: MotionValue<number>;
  block: ScrollTextBlock;
}) {
  const { start, end, content, className = '', yOffset = 60 } = block;
  const fadeIn = start + (end - start) * 0.15;
  const fadeOut = end - (end - start) * 0.15;

  const opacity = useTransform(progress, [start, fadeIn, fadeOut, end], [0, 1, 1, 0]);
  const y = useTransform(progress, [start, end], [yOffset, -yOffset]);

  return (
    <motion.div
      style={{ opacity, y }}
      className={`pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center ${className}`}
    >
      {content}
    </motion.div>
  );
}
