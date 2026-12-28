import { motion, useReducedMotion } from 'framer-motion';

const VARIANTS = {
  primary:
    'bg-gradient-to-r from-[#EA580C] to-[#DC2626] text-white hover:from-[#DC2626] hover:to-[#B91C1C] shadow-md shadow-orange-600/25 border border-orange-500/40',
  secondary:
    'bg-royal text-white hover:bg-navy shadow-md shadow-blue-900/20 border border-royal',
  yellow:
    'bg-bright-yellow text-navy hover:bg-amber-400 shadow-md shadow-amber-500/25 border border-amber-400 font-bold',
  outline:
    'bg-white text-navy hover:bg-slate-50 border border-slate-300 shadow-xs',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-sm rounded-xl',
  md: 'px-5 py-2.5 text-base rounded-xl',
  lg: 'px-6 py-3.5 text-base sm:text-lg rounded-2xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ...props
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileTap={prefersReduced || disabled ? undefined : { scale: 0.97 }}
      whileHover={prefersReduced || disabled ? undefined : { y: -1 }}
      transition={{ duration: 0.15 }}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
