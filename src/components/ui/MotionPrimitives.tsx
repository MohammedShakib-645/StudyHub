import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export const EASE_PREMIUM: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const PageTransition: React.FC<{ children: React.ReactNode; pageKey: string }> = ({
  children,
  pageKey,
}) => {
  const shouldReduce = useReducedMotion();
  return (
    <motion.div
      key={pageKey}
      initial={shouldReduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
      transition={{ duration: shouldReduce ? 0.05 : 0.22, ease: EASE_PREMIUM }}
      className="w-full min-h-full"
    >
      {children}
    </motion.div>
  );
};

export const StaggerContainer: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const shouldReduce = useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: shouldReduce ? 0 : 0.045,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const StaggerItem: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const shouldReduce = useReducedMotion();
  return (
    <motion.div
      variants={{
        hidden: shouldReduce ? { opacity: 1 } : { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: shouldReduce ? 0.05 : 0.26, ease: EASE_PREMIUM },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedProgressBar: React.FC<{
  value: number;
  className?: string;
  barClassName?: string;
}> = ({ value, className = '', barClassName = 'bg-blue-500' }) => {
  const clamped = Math.max(0, Math.min(100, value));
  const shouldReduce = useReducedMotion();
  return (
    <div
      className={`h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/[0.07] ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: shouldReduce ? 0.05 : 0.55, ease: EASE_PREMIUM }}
        className={`h-full rounded-full ${barClassName}`}
      />
    </div>
  );
};

export const ModalShell: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'max-w-xl', children }) => {
  const shouldReduce = useReducedMotion();
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />
          <motion.div
            initial={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.2, ease: EASE_PREMIUM }}
            className={`relative z-10 w-full ${maxWidth} surface-card rounded-xl overflow-hidden max-h-[90vh] flex flex-col`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                  {title}
                </h3>
                {subtitle && (
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
              >
                Esc
              </button>
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
