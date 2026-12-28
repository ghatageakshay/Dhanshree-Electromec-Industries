const BADGE_STYLES = {
  new: 'bg-bright-yellow text-navy border border-navy/15',
  ongoing: 'bg-royal text-white',
  closed: 'bg-poster-red/10 text-poster-red border border-poster-red/30',
  recommended: 'bg-poster-red text-white',
  active: 'bg-emerald-600 text-white',
  expired: 'bg-poster-red text-white',
  info: 'bg-sky-blue text-navy border border-royal/20',
};

export function Badge({ children, variant = 'info', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wide ${BADGE_STYLES[variant] || BADGE_STYLES.info} ${className}`}
    >
      {children}
    </span>
  );
}
