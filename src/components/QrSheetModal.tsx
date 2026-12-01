import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, Lock, Clock, X } from 'lucide-react';
import { LinkRecord } from '../types/link';
import { formatCountdown, getLinkStatus, getRecordShortUrl, getRecordShortUrlParts } from '../utils/links';
import { StatusIndicator } from './StatusIndicator';

interface QrSheetModalProps {
  record: LinkRecord | null;
  isNewCreation?: boolean;
  onClose: () => void;
  onCopy: (text: string, label?: string) => void;
  onTestRedirect: (alias: string) => void;
}

export function QrSheetModal({
  record,
  isNewCreation = false,
  onClose,
  onCopy,
  onTestRedirect,
}: QrSheetModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!record) {
      setQrDataUrl(null);
      return;
    }

    const shortUrl = getRecordShortUrl(record);
    QRCode.toDataURL(shortUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: '#1D1D1F',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(null));
  }, [record]);

  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  const handleCopyClick = () => {
    if (!record) return;
    const shortUrl = getRecordShortUrl(record);
    onCopy(shortUrl, 'Copied to clipboard');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl || !record) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `snaplink-${record.alias}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const shortUrl = record ? getRecordShortUrl(record) : '';
  const shortParts = record ? getRecordShortUrlParts(record) : null;
  const status = record ? getLinkStatus(record) : null;

  return (
    <AnimatePresence>
      {record && status && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-sheet-title"
        >
          {/* Frosted backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/25 backdrop-blur-sm"
          />

          {/* macOS Sheet */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[440px] overflow-hidden rounded-2xl border border-black/[0.08] bg-white/95 shadow-[0_24px_60px_rgba(0,0,0,0.18)] backdrop-blur-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <h2 id="qr-sheet-title" className="text-[16px] font-semibold tracking-[-0.01em] text-[#1D1D1F]">
                  {isNewCreation ? 'Short Link Ready' : `QR Code · ${record.alias}`}
                </h2>
                <StatusIndicator status={status} compact />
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

            {/* Content */}
            <div className="space-y-5 p-6">
              {/* Short Link Copy Row */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[12px] text-[#6E6E73]">
                  <span>Shortened URL</span>
                  <span className="font-mono tabular-nums">{formatCountdown(record.expiresAt)}</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-1.5 pl-3">
                  <a
                    href={shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Open ${shortUrl}`}
                    className="flex min-w-0 flex-1 items-center font-mono text-[13px] font-medium hover:opacity-80"
                  >
                    <span className="truncate text-[#6E6E73]">{shortParts?.origin}</span>
                    <span className="shrink-0 font-semibold text-[#0071E3]">{shortParts?.path}</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyClick}
                    className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[#0071E3] px-3.5 py-2 text-[12.5px] font-medium text-white shadow-xs transition-all hover:bg-[#0062C4] active:scale-[0.98]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* QR Code Preview */}
              <div className="flex flex-col items-center rounded-xl border border-black/[0.06] bg-[#F5F5F7]/70 p-5">
                <div className="flex h-44 w-44 items-center justify-center overflow-hidden rounded-xl border border-black/[0.06] bg-white p-2.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code for ${shortUrl}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="h-full w-full animate-pulse rounded-lg bg-black/[0.05]" />
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] text-[#6E6E73]">
                  <span className="max-w-[260px] truncate">{record.targetUrl}</span>
                  {record.passwordHash && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#B25E00]">
                        <Lock className="h-3 w-3" strokeWidth={2} />
                        Password required
                      </span>
                    </>
                  )}
                  {record.expiresAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" strokeWidth={2} />
                        {record.ttlLabel}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!qrDataUrl}
                  className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.1] bg-white px-4 py-2.5 text-[13px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] disabled:opacity-50"
                >
                  <Download className="h-4 w-4 text-[#0071E3]" strokeWidth={2} />
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const alias = record.alias;
                    onClose();
                    onTestRedirect(alias);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1D1D1F] px-4 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-black"
                >
                  <ExternalLink className="h-4 w-4" strokeWidth={2} />
                  <span>Test Redirect</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
