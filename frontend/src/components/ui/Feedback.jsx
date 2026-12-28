export function SkeletonLoader({ className = 'h-24 w-full' }) {
  return (
    <div
      className={`animate-pulse rounded-2xl bg-sky-blue/60 border border-royal/10 ${className}`}
      aria-hidden="true"
    />
  );
}

export function EmptyState({ title, subtitle, icon: Icon, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-sky-blue/30 rounded-2xl border-2 border-dashed border-royal/30">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-bright-yellow text-navy flex items-center justify-center mb-4 shadow-sm">
          <Icon className="w-7 h-7" />
        </div>
      )}
      <h3 className="text-lg font-bold text-navy">{title}</h3>
      {subtitle && <p className="text-sm text-royal/80 mt-1 max-w-md">{subtitle}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
