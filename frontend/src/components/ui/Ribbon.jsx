export function Ribbon({ children, className = '' }) {
  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      <div className="relative bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-white font-heading font-extrabold text-xs sm:text-sm tracking-wide px-5 py-1.5 rounded-full shadow-md border border-amber-300/60">
        {children}
      </div>
    </div>
  );
}
