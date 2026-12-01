import { AnimatePresence, motion } from 'motion/react';
import { Check } from 'lucide-react';
import { ToastMessage } from '../types/link';

interface ToastPillProps {
  toast: ToastMessage | null;
}

export function ToastPill({ toast }: ToastPillProps) {
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 whitespace-nowrap rounded-full bg-[#1D1D1F]/92 px-4 py-2 text-[13px] font-medium text-white shadow-[0_10px_28px_rgba(0,0,0,0.22)] backdrop-blur-xl"
          >
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#34C759]/20 text-[#34C759]">
              <Check className="h-3 w-3" strokeWidth={2.5} />
            </span>
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
