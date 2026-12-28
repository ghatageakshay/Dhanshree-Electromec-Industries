import { motion, useReducedMotion } from 'framer-motion';

export function Card({
  children,
  className = '',
  interactive = false,
  onClick,
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      onClick={onClick}
      whileHover={
        interactive && !prefersReduced
          ? { y: -4, transition: { duration: 0.2 } }
          : undefined
      }
      className={`bg-white rounded-2xl border-2 border-royal/25 shadow-sm hover:border-royal/60 transition-colors ${
        interactive ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}
