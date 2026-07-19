'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { useImageSequence } from '@/hooks/useImageSequence';
import { buildFrameUrls, drawCover } from './drawCover';
import NavDots from './NavDots';
import Hotspot from './Hotspot';
import GlassModal from './GlassModal';
import type { HotspotConfig, SequenceConfig } from './types';

if (typeof window !== 'undefined') {
  // Les plugins GSAP touchent au DOM/window : enregistrement client uniquement.
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
}

interface ScrollStorySequenceProps {
  /** exactement 3 séquences : entrée, galerie, exposition */
  sequences: [SequenceConfig, SequenceConfig, SequenceConfig];
  /** lissage du scrub GSAP : true = instantané, un nombre = délai en secondes (défaut 1) */
  scrub?: number | boolean;
  /** vitesse du mode "lecture automatique", en frames par seconde (défaut 24) */
  autoplayFps?: number;
  className?: string;
}

export default function ScrollStorySequence({
  sequences,
  scrub = 1,
  autoplayFps = 24,
  className = '',
}: ScrollStorySequenceProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Index de séquence / frame actifs : des refs (pas du state), pour ne jamais
  // re-render React sur un tick de scroll — tout se joue directement dans le canvas.
  const currentSeqRef = useRef(0);
  const currentFrameRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  // Le ScrollTrigger principal, gardé en ref pour calculer les positions de scroll
  // cible (navigation par points, autoplay) en dehors du callback onUpdate.
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const boundsRef = useRef<number[]>([]); // bornes cumulées (0-1) de chaque séquence
  const autoplayTweenRef = useRef<gsap.core.Tween | null>(null);

  const dotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const progressLineRef = useRef<HTMLDivElement | null>(null);
  const hotspotRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [isPlaying, setIsPlaying] = useState(false);
  const [openHotspot, setOpenHotspot] = useState<HotspotConfig | null>(null);

  // --- Étape 1 : précharger les 3 séquences d'images (une fois, au montage) ---
  const urls1 = useMemo(() => buildFrameUrls(sequences[0]), [sequences]);
  const urls2 = useMemo(() => buildFrameUrls(sequences[1]), [sequences]);
  const urls3 = useMemo(() => buildFrameUrls(sequences[2]), [sequences]);

  const { images: images1, isLoaded: loaded1 } = useImageSequence(urls1);
  const { images: images2, isLoaded: loaded2 } = useImageSequence(urls2);
  const { images: images3, isLoaded: loaded3 } = useImageSequence(urls3);

  const isAllLoaded = loaded1 && loaded2 && loaded3;
  const imagesBySequence = useMemo(() => [images1, images2, images3], [images1, images2, images3]);

  const totalVh = useMemo(() => sequences.reduce((sum, s) => sum + (s.vh ?? 300), 0), [sequences]);

  // --- Étape 2 : dessiner la frame courante sur le canvas, via requestAnimationFrame ---
  const drawCurrent = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = imagesBySequence[currentSeqRef.current]?.[currentFrameRef.current];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    drawCover(ctx, canvas, img);
  }, [imagesBySequence]);

  const requestDraw = useCallback(() => {
    if (rafRef.current !== null) return; // un seul draw programmé par frame d'écran
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawCurrent();
    });
  }, [drawCurrent]);

  // --- Étape 3 : dimensionner le canvas sur la fenêtre (et au resize) ---
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      requestDraw();
      ScrollTrigger.refresh();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [requestDraw]);

  // --- Étape 4 : dès que tout est chargé, afficher la toute première image ---
  useLayoutEffect(() => {
    if (isAllLoaded) requestDraw();
  }, [isAllLoaded, requestDraw]);

  // --- Étape 5 : masquer la scrollbar native pendant l'expérience ---
  // Le scroll reste actif (c'est lui qui pilote l'animation via la molette),
  // seule la barre visuelle est masquée pour renforcer l'illusion d'un "player" figé.
  useEffect(() => {
    document.documentElement.classList.add('story-scroll-hidden');
    return () => document.documentElement.classList.remove('story-scroll-hidden');
  }, []);

  // --- Étape 6 : parallaxe souris — léger déplacement/tilt du canvas (CSS transform),
  //     indépendant du dessin des frames, pour une sensation de profondeur au repos ---
  useEffect(() => {
    const pin = pinRef.current;
    const canvas = canvasRef.current;
    if (!pin || !canvas) return;

    // quickTo : interpolation GSAP très performante pour des mises à jour à haute fréquence
    // (mousemove) sans jamais repasser par React.
    const moveX = gsap.quickTo(canvas, 'x', { duration: 0.6, ease: 'power3.out' });
    const moveY = gsap.quickTo(canvas, 'y', { duration: 0.6, ease: 'power3.out' });
    const tiltX = gsap.quickTo(canvas, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const tiltY = gsap.quickTo(canvas, 'rotationY', { duration: 0.6, ease: 'power3.out' });

    const handleMouseMove = (e: MouseEvent) => {
      const normX = e.clientX / window.innerWidth - 0.5; // -0.5 à 0.5
      const normY = e.clientY / window.innerHeight - 0.5;

      moveX(normX * 24); // déplacement max ±12px
      moveY(normY * 24);
      tiltY(normX * 4); // inclinaison max ±2deg
      tiltX(-normY * 4);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // --- Étape 7 : le coeur du système — un seul ScrollTrigger qui pin le canvas
  //     pendant toute la hauteur du wrapper, enchaîne les 3 séquences, et pilote
  //     la navigation latérale + les hotspots ---
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const pin = pinRef.current;
    if (!wrapper || !pin) return;

    // Poids de chaque séquence (en vh) -> bornes cumulées de progression (0 à 1).
    const weights = sequences.map((s) => s.vh ?? 300);
    const total = weights.reduce((a, b) => a + b, 0);
    const bounds = weights.reduce<number[]>((acc, w, i) => {
      const previousEnd = i === 0 ? 0 : acc[i - 1];
      acc.push(previousEnd + w / total);
      return acc;
    }, []);
    boundsRef.current = bounds;

    // Aplatit les hotspots de chaque séquence, avec l'index de la séquence à
    // laquelle chacun appartient (ils ne doivent être visibles QUE sur celle-ci).
    const hotspotEntries = sequences.flatMap((seq, seqIndex) =>
      (seq.hotspots ?? []).map((h) => ({ id: h.id, seqIndex, keyframes: h.keyframes }))
    );
    const FADE_MARGIN_FRAMES = 4; // durée du fondu d'entrée/sortie, en nombre d'images

    // Pour une séquence + un numéro d'image donnés, met à jour la position (interpolée
    // entre les 2 keyframes qui encadrent l'image courante) et l'opacité de chaque hotspot.
    const updateHotspots = (activeSeqIndex: number, frameIndex: number) => {
      hotspotEntries.forEach(({ id, seqIndex: ownerSeqIndex, keyframes }) => {
        const el = hotspotRefs.current.get(id);
        if (!el) return;

        // Un hotspot n'existe que dans SA séquence : masqué partout ailleurs.
        if (ownerSeqIndex !== activeSeqIndex) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        const first = keyframes[0];
        const last = keyframes[keyframes.length - 1];

        // Hors de la plage [première image - marge, dernière image + marge] : invisible.
        if (frameIndex < first.frame - FADE_MARGIN_FRAMES || frameIndex > last.frame + FADE_MARGIN_FRAMES) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }

        // Fondu d'entrée avant la 1ère image, fondu de sortie après la dernière, plein entre les deux.
        let opacity = 1;
        if (frameIndex < first.frame) {
          opacity = (frameIndex - (first.frame - FADE_MARGIN_FRAMES)) / FADE_MARGIN_FRAMES;
        } else if (frameIndex > last.frame) {
          opacity = (last.frame + FADE_MARGIN_FRAMES - frameIndex) / FADE_MARGIN_FRAMES;
        }
        opacity = Math.min(1, Math.max(0, opacity));

        // Position : interpolation linéaire entre les deux keyframes qui encadrent l'image courante,
        // pour que le point suive le déplacement de l'objet visé au fil des images.
        let point = { x: first.x, y: first.y };
        if (frameIndex >= last.frame) {
          point = { x: last.x, y: last.y };
        } else if (frameIndex > first.frame) {
          for (let i = 0; i < keyframes.length - 1; i++) {
            const a = keyframes[i];
            const b = keyframes[i + 1];
            if (frameIndex >= a.frame && frameIndex <= b.frame) {
              const t = (frameIndex - a.frame) / (b.frame - a.frame || 1);
              point = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
              break;
            }
          }
        }

        el.style.opacity = String(opacity);
        el.style.pointerEvents = opacity > 0.05 ? 'auto' : 'none';
        el.style.left = `${point.x}%`;
        el.style.top = `${point.y}%`;
      });
    };

    // Convertit une progression globale (0-1) en (index de séquence, index de frame).
    const updateFromProgress = (progress: number) => {
      let seqIndex = bounds.findIndex((b) => progress <= b);
      if (seqIndex === -1) seqIndex = sequences.length - 1;

      const startBound = seqIndex === 0 ? 0 : bounds[seqIndex - 1];
      const endBound = bounds[seqIndex];
      const span = endBound - startBound || 1;
      const localProgress = Math.min(1, Math.max(0, (progress - startBound) / span));

      const frameCount = sequences[seqIndex].frameCount;
      const frameIndex = Math.min(
        frameCount - 1,
        Math.max(0, Math.floor(localProgress * (frameCount - 1)))
      );

      if (seqIndex !== currentSeqRef.current || frameIndex !== currentFrameRef.current) {
        currentSeqRef.current = seqIndex;
        currentFrameRef.current = frameIndex;
        requestDraw();
      }

      // Navigation latérale : point actif + hauteur de la ligne de progression.
      dotRefs.current.forEach((dot, i) => {
        dot?.setAttribute('data-active', String(i === seqIndex));
      });
      if (progressLineRef.current) {
        progressLineRef.current.style.height = `${progress * 100}%`;
      }

      // Hotspots : position + opacité recalculées à partir du numéro d'image courant.
      updateHotspots(seqIndex, frameIndex);
    };

    // Un seul ScrollTrigger : le wrapper (très grand) défile, "pin" garde le canvas
    // figé à l'écran (sticky) pendant toute la durée. scrub lisse le suivi de la molette.
    const trigger = ScrollTrigger.create({
      trigger: wrapper,
      start: 'top top',
      end: 'bottom bottom',
      pin,
      scrub,
      onUpdate: (self) => updateFromProgress(self.progress),
    });
    scrollTriggerRef.current = trigger;

    updateFromProgress(0);

    return () => {
      trigger.kill();
      scrollTriggerRef.current = null;
    };
  }, [sequences, scrub, requestDraw]);

  // --- Étape 8 : navigation par points — scroll fluide vers le début d'une séquence ---
  const handleNavigate = useCallback((index: number) => {
    const trigger = scrollTriggerRef.current;
    const bounds = boundsRef.current;
    if (!trigger || !bounds.length) return;

    autoplayTweenRef.current?.kill();
    setIsPlaying(false);

    const startBound = index === 0 ? 0 : bounds[index - 1];
    const targetScroll = trigger.start + startBound * (trigger.end - trigger.start);

    gsap.to(window, {
      duration: 1.2,
      ease: 'power2.inOut',
      scrollTo: { y: targetScroll, autoKill: true },
    });
  }, []);

  // --- Étape 9 : mode "lecture automatique" façon film — scrolle la fenêtre
  //     programmatiquement à vitesse constante ; toute interaction manuelle l'arrête ---
  const stopAutoplay = useCallback(() => {
    autoplayTweenRef.current?.kill();
    autoplayTweenRef.current = null;
    setIsPlaying(false);
  }, []);

  const toggleAutoplay = useCallback(() => {
    const trigger = scrollTriggerRef.current;
    if (!trigger) return;

    if (isPlaying) {
      stopAutoplay();
      return;
    }

    const totalFrames = sequences.reduce((sum, s) => sum + s.frameCount, 0);
    const totalDuration = totalFrames / autoplayFps; // durée du "film" complet, en secondes
    const remainingProgress = 1 - trigger.progress;

    autoplayTweenRef.current = gsap.to(window, {
      duration: totalDuration * remainingProgress,
      ease: 'none',
      scrollTo: { y: trigger.end, autoKill: true },
      onComplete: () => setIsPlaying(false),
    });
    setIsPlaying(true);
  }, [isPlaying, sequences, autoplayFps, stopAutoplay]);

  // Toute interaction manuelle (molette, tactile) reprend la main sur l'autoplay.
  useEffect(() => {
    if (!isPlaying) return;
    const handleManualScroll = () => stopAutoplay();
    window.addEventListener('wheel', handleManualScroll, { passive: true });
    window.addEventListener('touchmove', handleManualScroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleManualScroll);
      window.removeEventListener('touchmove', handleManualScroll);
    };
  }, [isPlaying, stopAutoplay]);

  const allHotspots = useMemo(
    () => sequences.flatMap((s) => s.hotspots ?? []),
    [sequences]
  );

  return (
    <div ref={wrapperRef} className={`relative ${className}`} style={{ height: `${totalVh}vh` }}>
      <div
        ref={pinRef}
        className="relative h-screen w-full overflow-hidden bg-black"
        style={{ perspective: '1200px' }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ willChange: 'transform' }}
        />

        {!isAllLoaded && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">
            Chargement…
          </div>
        )}

        {allHotspots.map((hotspot) => (
          <Hotspot
            key={hotspot.id}
            hotspot={hotspot}
            registerRef={(id, el) => {
              if (el) hotspotRefs.current.set(id, el);
              else hotspotRefs.current.delete(id);
            }}
            onOpen={setOpenHotspot}
          />
        ))}

        <button
          type="button"
          onClick={toggleAutoplay}
          className="fixed bottom-8 left-1/2 z-40 -translate-x-1/2 rounded-full border border-white/30 bg-black/30 px-5 py-2 text-xs uppercase tracking-widest text-white backdrop-blur-md transition-colors hover:bg-white/10"
        >
          {isPlaying ? 'Pause' : 'Lecture auto'}
        </button>
      </div>

      <NavDots
        count={sequences.length}
        labels={sequences.map((s) => s.label ?? '')}
        onNavigate={handleNavigate}
        registerDotRef={(index, el) => {
          dotRefs.current[index] = el;
        }}
        registerProgressLineRef={(el) => {
          progressLineRef.current = el;
        }}
      />

      {openHotspot && (
        <GlassModal
          title={openHotspot.title}
          description={openHotspot.description}
          onClose={() => setOpenHotspot(null)}
        />
      )}
    </div>
  );
}
