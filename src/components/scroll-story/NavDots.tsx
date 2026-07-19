'use client';

interface NavDotsProps {
  count: number;
  labels?: string[];
  onNavigate: (index: number) => void;
  registerDotRef: (index: number, el: HTMLButtonElement | null) => void;
  registerProgressLineRef: (el: HTMLDivElement | null) => void;
}

/**
 * Navigation latérale : une fine ligne de progression globale + un point par séquence.
 * L'état visuel (point actif, hauteur de la ligne) est mis à jour de façon impérative
 * par le parent via les refs enregistrées ici, pas par du state React.
 */
export default function NavDots({
  count,
  labels,
  onNavigate,
  registerDotRef,
  registerProgressLineRef,
}: NavDotsProps) {
  return (
    <nav className="fixed right-6 top-1/2 z-40 flex -translate-y-1/2 items-center gap-6 sm:right-10">
      <div className="relative h-40 w-px bg-white/20">
        <div
          ref={registerProgressLineRef}
          className="absolute left-0 top-0 w-px bg-white"
          style={{ height: '0%' }}
        />
      </div>

      <ul className="flex flex-col gap-5">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <button
              ref={(el) => registerDotRef(i, el)}
              type="button"
              onClick={() => onNavigate(i)}
              aria-label={labels?.[i] ?? `Séquence ${i + 1}`}
              className="group flex items-center gap-3"
            >
              <span className="h-2.5 w-2.5 rounded-full border border-white/50 bg-white/20 transition-all duration-300 group-hover:bg-white/60 group-data-[active=true]:scale-125 group-data-[active=true]:bg-white" />
              {labels?.[i] && (
                <span className="hidden text-xs uppercase tracking-widest text-white/60 transition-colors group-hover:text-white sm:inline">
                  {labels[i]}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
