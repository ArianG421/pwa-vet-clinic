// The small paw that sits in front of eyebrow labels on the clinic's site.
export function PawIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden="true">
      <ellipse cx="6" cy="9.5" rx="2.1" ry="2.7" transform="rotate(-18 6 9.5)" />
      <ellipse cx="10" cy="5.6" rx="2.1" ry="2.8" transform="rotate(-6 10 5.6)" />
      <ellipse cx="14.6" cy="5.8" rx="2.1" ry="2.8" transform="rotate(8 14.6 5.8)" />
      <ellipse cx="18.4" cy="10" rx="2" ry="2.6" transform="rotate(22 18.4 10)" />
      <path d="M12.2 11.2c-2.6 0-5.4 3.4-5.4 6 0 1.8 1.3 2.6 2.8 2.6 1.1 0 1.8-.5 2.6-.5s1.5.5 2.6.5c1.5 0 2.8-.8 2.8-2.6 0-2.6-2.8-6-5.4-6z" />
    </svg>
  );
}

export function Eyebrow({ children, className = "", paw = true }: { children: React.ReactNode; className?: string; paw?: boolean }) {
  return (
    <p className={`eyebrow ${className}`}>
      {paw && <PawIcon className="h-3.5 w-3.5 text-accent-400" />}
      {children}
    </p>
  );
}
