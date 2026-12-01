import { useEffect, useState, FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ExternalLink, X } from 'lucide-react';
import { LinkRecord } from '../types/link';
import { extractCodeFromInput, getLinkStatus } from '../utils/links';
import { StatusIndicator } from './StatusIndicator';

interface TestCodeModalProps {
  isOpen: boolean;
  links: LinkRecord[];
  onClose: () => void;
  onLaunchCode: (code: string) => void;
}

export function TestCodeModal({ isOpen, links, onClose, onLaunchCode }: TestCodeModalProps) {
  const [codeInput, setCodeInput] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setCodeInput('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const raw = codeInput.trim();
    const matchedByShortUrl = links.find(
      (item) => item.shortUrl && item.shortUrl.toLowerCase() === raw.toLowerCase()
    );
    const cleaned = matchedByShortUrl ? matchedByShortUrl.alias : extractCodeFromInput(raw);
    if (!cleaned) return;
    onClose();
    onLaunchCode(cleaned);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-code-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/25 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[420px] overflow-hidden rounded-2xl border border-black/[0.08] bg-white/95 shadow-[0_24px_60px_rgba(0,0,0,0.18)] backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-[#0071E3]" strokeWidth={2} />
                <h2 id="test-code-title" className="text-[15px] font-semibold text-[#1D1D1F]">
                  Test Short Link Redirect
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#6E6E73] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F]"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <form onSubmit={handleSubmit} className="space-y-3">
                <label className="block text-[12.5px] font-medium text-[#6E6E73]">
                  Enter any short code to simulate visiting it
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="e.g. cloud-arch or missing-404"
                    autoFocus
                    className="h-10 min-w-0 flex-1 rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3.5 font-mono text-[13px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!codeInput.trim()}
                    className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0071E3] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#0062C4] disabled:opacity-45"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  </button>
                </div>
              </form>

              <div className="border-t border-black/[0.06] pt-3.5">
                <p className="mb-2 text-[12px] font-medium text-[#6E6E73]">Quick test scenarios</p>
                <div className="flex flex-col gap-1.5">
                  {links.slice(0, 4).map((item) => {
                    const status = getLinkStatus(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchCode(item.alias);
                        }}
                        className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F5F5F7]/70 px-3 py-2 text-left transition-colors hover:bg-[#F5F5F7]"
                      >
                        <span className="truncate font-mono text-[12.5px] font-medium text-[#1D1D1F]">
                          /{item.alias}
                        </span>
                        <StatusIndicator status={status} compact />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onLaunchCode('non-existent-404');
                    }}
                    className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F5F5F7]/70 px-3 py-2 text-left transition-colors hover:bg-[#F5F5F7]"
                  >
                    <span className="truncate font-mono text-[12.5px] font-medium text-[#1D1D1F]">
                      /non-existent-404
                    </span>
                    <span className="rounded-md bg-black/[0.06] px-2 py-0.5 text-[11.5px] font-medium text-[#6E6E73]">
                      404 Not Found
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
