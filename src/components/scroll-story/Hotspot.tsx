'use client';

import type { HotspotConfig } from './types';

interface HotspotProps {
  hotspot: HotspotConfig;
  registerRef: (id: string, el: HTMLButtonElement | null) => void;
  onOpen: (hotspot: HotspotConfig) => void;
}

/**
 * Petit cercle blanc "+" positionné en absolu sur le canvas. Sa position (left/top)
 * ET son opacité sont réécrites à chaque frame par le parent (via la ref), pixel
 * par pixel synchronisées avec le numéro d'image affiché — pas de re-render React.
 */
export default function Hotspot({ hotspot, registerRef, onOpen }: HotspotProps) {
  return (
    <button
      ref={(el) => registerRef(hotspot.id, el)}
      type="button"
      onClick={() => onOpen(hotspot)}
      style={{
        left: `${hotspot.keyframes[0].x}%`,
        top: `${hotspot.keyframes[0].y}%`,
        opacity: 0,
        pointerEvents: 'none',
      }}
      className="absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ease-linear"
      aria-label={hotspot.title}
    >
      <span className="relative flex h-8 w-8 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/40" />
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full border border-white/80 bg-black/20 backdrop-blur-sm">
          <span className="pointer-events-none text-xs font-light leading-none text-white">+</span>
        </span>
      </span>
    </button>
  );
}
