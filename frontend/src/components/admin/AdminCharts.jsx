import { Card } from '../ui/Card';

export function JobStatusDonutChart({ jobsByStatus = [], onSelectStatus }) {
  const counts = {
    new: jobsByStatus.find((x) => x.status === 'new')?.count || 0,
    ongoing: jobsByStatus.find((x) => x.status === 'ongoing')?.count || 0,
    closed: jobsByStatus.find((x) => x.status === 'closed')?.count || 0,
  };
  const total = Math.max(1, counts.new + counts.ongoing + counts.closed);

  const segments = [
    { key: 'new', label: 'New', count: counts.new, color: '#10B981' },
    { key: 'ongoing', label: 'Ongoing', count: counts.ongoing, color: '#F59E0B' },
    { key: 'closed', label: 'Closed', count: counts.closed, color: '#EF4444' },
  ];

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <Card className="p-5 border border-slate-200 flex flex-col justify-between">
      <h3 className="font-heading font-extrabold text-base text-navy mb-4">
        Job Status Distribution
      </h3>

      <div className="flex items-center justify-center my-2">
        <svg viewBox="0 0 160 160" className="w-44 h-44 -rotate-90">
          {segments.map((seg) => {
            const dash = (seg.count / total) * circumference;
            const offset = -cumulative;
            cumulative += dash;
            if (seg.count === 0) return null;
            return (
              <circle
                key={seg.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="26"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                className="cursor-pointer hover:opacity-85 transition-opacity"
                onClick={() => onSelectStatus && onSelectStatus(seg.key)}
              />
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 mt-3">
        {segments.map((seg) => (
          <button
            key={seg.key}
            type="button"
            onClick={() => onSelectStatus && onSelectStatus(seg.key)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy cursor-pointer"
          >
            <span
              className="w-3 h-2 rounded-xs inline-block"
              style={{ backgroundColor: seg.color }}
            />
            <span>
              {seg.label} ({seg.count})
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}

export function JobsByCategoryBarChart({ jobsByCategory = [], lang = 'en' }) {
  const items = jobsByCategory.slice(0, 6);
  const maxVal = Math.max(1, ...items.map((i) => i.count));

  return (
    <Card className="p-5 border border-slate-200 flex flex-col justify-between">
      <h3 className="font-heading font-extrabold text-base text-navy mb-4">
        Jobs by Service Category
      </h3>

      {items.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-slate-400">
          No category data
        </div>
      ) : (
        <div className="h-48 flex items-end justify-between gap-2 sm:gap-3 pt-4 border-b border-slate-200 pb-2">
          {items.map((item) => {
            const pct = Math.max(10, Math.round((item.count / maxVal) * 100));
            const label =
              (lang === 'mr' ? item.nameMr : item.nameEn) || 'Service';
            return (
              <div
                key={item._id || label}
                className="flex-1 flex flex-col items-center justify-end h-full group"
              >
                <span className="text-[11px] font-bold text-slate-600 mb-1">
                  {item.count}
                </span>
                <div
                  className="w-full max-w-[44px] bg-[#527A9A] group-hover:bg-royal rounded-t-md transition-all"
                  style={{ height: `${pct}%` }}
                  title={`${label}: ${item.count}`}
                />
              </div>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex justify-between gap-2 pt-2">
          {items.map((item) => {
            const label =
              (lang === 'mr' ? item.nameMr : item.nameEn) || 'Service';
            return (
              <div
                key={item._id || label}
                className="flex-1 text-center text-[10px] font-semibold text-slate-500 truncate"
                title={label}
              >
                {label}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
