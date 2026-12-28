import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';

/**
 * Reusable multi-select dropdown with checkboxes and removable selected chips.
 * options: Array<{ value: string, label: string }>
 * selectedValues: string[]
 * onToggle: (value: string) => void
 */
export function MultiSelectDropdown({
  options = [],
  selectedValues = [],
  onToggle,
  placeholder = 'Select options...',
  emptyText = 'No options available',
  icon: Icon,
  chipClassName = 'bg-royal/10 text-royal border-royal/25',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedOptions = options.filter((opt) => selectedValues.includes(opt.value));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:border-royal focus:border-royal outline-none flex items-center justify-between gap-2 text-left text-sm cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {Icon && <Icon className="w-4 h-4 text-royal shrink-0" />}
          {selectedOptions.length === 0 ? (
            <span className="text-slate-400 truncate">{placeholder}</span>
          ) : (
            <span className="text-navy font-semibold truncate">
              {selectedOptions.map((o) => o.label).join(', ')}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-30 max-h-60 overflow-y-auto py-1">
          {options.length === 0 ? (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">{emptyText}</div>
          ) : (
            options.map((opt) => {
              const checked = selectedValues.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onToggle(opt.value)}
                  className={`w-full px-3.5 py-2.5 text-left text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-royal/5 text-navy font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                      checked
                        ? 'bg-royal border-royal text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {selectedOptions.map((opt) => (
            <span
              key={opt.value}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${chipClassName}`}
            >
              <span>{opt.label}</span>
              <button
                type="button"
                onClick={() => onToggle(opt.value)}
                aria-label={`Remove ${opt.label}`}
                className="hover:opacity-75 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
