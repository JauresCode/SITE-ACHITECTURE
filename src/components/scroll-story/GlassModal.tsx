'use client';

interface GlassModalProps {
  title: string;
  description: string;
  onClose: () => void;
}

export default function GlassModal({ title, description, onClose }: GlassModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6"
      onClick={onClose}
    >
      <div
        className="max-w-md rounded-2xl border border-white/20 bg-white/10 p-8 text-white shadow-2xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-3 text-2xl font-semibold tracking-tight">{title}</h3>
        <p className="mb-6 text-sm leading-relaxed text-white/80">{description}</p>
        <button
          onClick={onClose}
          className="rounded-full border border-white/30 px-5 py-2 text-sm transition-colors hover:bg-white/10"
        >
          Fermer
        </button>
      </div>
    </div>
  );
}
