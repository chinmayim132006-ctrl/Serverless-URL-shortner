import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import { LinkRecord } from '../types/link';

interface ConfirmDeleteModalProps {
  record: LinkRecord | null;
  onCancel: () => void;
  onConfirm: (id: string) => void;
}

export function ConfirmDeleteModal({ record, onCancel, onConfirm }: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onCancel]);

  return (
    <AnimatePresence>
      {record && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-sheet-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/25 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[360px] rounded-2xl border border-black/[0.08] bg-white/95 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.18)] backdrop-blur-2xl"
          >
            <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#FF3B30]/[0.1] text-[#D70015]">
              <Trash2 className="h-5 w-5" strokeWidth={2} />
            </div>

            <h2 id="delete-sheet-title" className="text-[16px] font-semibold text-[#1D1D1F]">
              Delete “{record.alias}”?
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#6E6E73]">
              This short link and its click analytics ({record.clicks.toLocaleString()} clicks) will be permanently removed. Visitors will see a 404 page.
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 whitespace-nowrap rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-4 py-2 text-[13px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onConfirm(record.id)}
                className="flex-1 whitespace-nowrap rounded-xl bg-[#FF3B30] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#E02E24]"
              >
                Delete Link
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
