'use client';

import { ReactLenis, useLenis } from '@studio-freight/react-lenis';
import type { ComponentProps, ReactNode } from 'react';

// Dérivé des props du composant lui-même : évite d'importer les types
// depuis "@studio-freight/lenis" (la copie racine du package expose un
// "exports" cassé pour TypeScript ; react-lenis embarque sa propre copie saine).
type LenisOptions = ComponentProps<typeof ReactLenis>['options'];

interface LenisProviderProps {
  children: ReactNode;
  root?: boolean;
  options?: LenisOptions;
}

export function LenisProvider({ children, root = true, options }: LenisProviderProps) {
  return (
    <ReactLenis root={root} options={options}>
      {children as never}
    </ReactLenis>
  );
}

export { useLenis };
