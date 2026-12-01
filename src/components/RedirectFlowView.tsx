import { useEffect, useRef, useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DeviceType, LinkRecord } from '../types/link';
import { unlockServerLink } from '../store/linkStorage';
import { verifyPassword } from '../utils/crypto';
import {
  detectDeviceType,
  formatTimestamp,
  isLinkExpired,
  isLinkLimitReached,
} from '../utils/links';
import { SquircleIcon } from './SquircleIcon';

interface RedirectFlowViewProps {
  code: string;
  record: LinkRecord | undefined;
  isDirectUrlEntry: boolean;
  onRecordVisit: (alias: string, device: DeviceType) => void;
  onUnlockRecord?: (record: LinkRecord) => void;
  onExit: () => void;
}

export function RedirectFlowView({
  code,
  record,
  isDirectUrlEntry,
  onRecordVisit,
  onUnlockRecord,
  onExit,
}: RedirectFlowViewProps) {
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [loggedDevice, setLoggedDevice] = useState<DeviceType | null>(null);

  const hasRecordedRef = useRef<string | null>(null);

  const expired = record ? isLinkExpired(record) : false;
  const limitReached = record ? isLinkLimitReached(record) : false;
  const requiresPassword = Boolean(record && !expired && !limitReached && record.passwordHash && !unlocked);
  const canProceed = Boolean(record && !expired && !limitReached && !requiresPassword);

  // Record valid visit exactly once per code visit
  useEffect(() => {
    if (!canProceed || !record) return;
    if (hasRecordedRef.current === `${record.alias}:${unlocked ? 'u' : 'o'}`) return;

    const device = detectDeviceType();
    hasRecordedRef.current = `${record.alias}:${unlocked ? 'u' : 'o'}`;
    setLoggedDevice(device);
    onRecordVisit(record.alias, device);

    // Auto-redirect only when opened as a standalone top-level browser tab via URL
    const isTopLevel = (() => {
      try {
        return window.self === window.top;
      } catch {
        return false;
      }
    })();

    if (isDirectUrlEntry && isTopLevel) {
      const timer = window.setTimeout(() => {
        window.location.assign(record.targetUrl);
      }, 900);
      return () => window.clearTimeout(timer);
    }
  }, [canProceed, record, unlocked, isDirectUrlEntry, onRecordVisit]);

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!record || !record.passwordHash) return;
    setUnlockError(null);

    if (!passwordInput.trim()) {
      setUnlockError('Enter the link password to continue.');
      return;
    }

    setIsChecking(true);
    try {
      const device = detectDeviceType();
      const serverResult = await unlockServerLink(record.alias, passwordInput, device);

      if (!serverResult.networkError) {
        if (!serverResult.ok) {
          setUnlockError(serverResult.error ?? 'Incorrect password. Please try again.');
          return;
        }
        hasRecordedRef.current = `${record.alias}:u`;
        setLoggedDevice(device);
        if (serverResult.record && onUnlockRecord) {
          onUnlockRecord(serverResult.record);
        }
        setUnlocked(true);
        return;
      }

      if (!record.passwordSalt) {
        setUnlockError('Unable to verify password right now.');
        return;
      }

      const valid = await verifyPassword(passwordInput, record.passwordSalt, record.passwordHash);
      if (!valid) {
        setUnlockError('Incorrect password. Please try again.');
        return;
      }
      setUnlocked(true);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#F5F5F7] px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[440px] rounded-2xl border border-black/[0.08] bg-white/90 p-7 shadow-[0_18px_48px_rgba(0,0,0,0.08)] backdrop-blur-2xl"
      >
        {/* Top brand anchor */}
        <div className="mb-6 flex items-center justify-between border-b border-black/[0.06] pb-4">
          <div className="flex items-center gap-2.5">
            <SquircleIcon size={26} />
            <span className="text-[14px] font-semibold text-[#1D1D1F]">SnapLink</span>
          </div>
          <span className="font-mono text-[12px] text-[#6E6E73]">/{code}</span>
        </div>

        {/* 1. 404 Not Found */}
        {!record && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF3B30]/[0.09] text-[#D70015]">
              <AlertCircle className="h-6 w-6" strokeWidth={2} />
            </div>
            <div className="font-mono text-[12px] font-semibold tracking-wide text-[#D70015]">
              HTTP 404 · NOT FOUND
            </div>
            <h1 className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              Link Not Found
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#6E6E73]">
              The short link <span className="font-mono text-[#1D1D1F]">/{code}</span> does not exist or has been removed by its owner.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0071E3] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0062C4]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              <span>Return to SnapLink</span>
            </button>
          </div>
        )}

        {/* 2. 410 Link Expired */}
        {record && expired && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF9500]/[0.12] text-[#B25E00]">
              <Clock className="h-6 w-6" strokeWidth={2} />
            </div>
            <div className="font-mono text-[12px] font-semibold tracking-wide text-[#B25E00]">
              HTTP 410 · LINK EXPIRED
            </div>
            <h1 className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              This Link Has Expired
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#6E6E73]">
              <span className="font-mono text-[#1D1D1F]">/{record.alias}</span> reached its{' '}
              {record.ttlLabel} TTL on{' '}
              <span className="tabular-nums">{formatTimestamp(record.expiresAt)}</span>.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0071E3] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0062C4]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              <span>Return to SnapLink</span>
            </button>
          </div>
        )}

        {/* 3. Click Limit Reached */}
        {record && !expired && limitReached && (
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF3B30]/[0.09] text-[#D70015]">
              <ShieldAlert className="h-6 w-6" strokeWidth={2} />
            </div>
            <div className="font-mono text-[12px] font-semibold tracking-wide text-[#D70015]">
              MAX VISITS · LIMIT REACHED
            </div>
            <h1 className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              Click Limit Reached
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#6E6E73]">
              <span className="font-mono text-[#1D1D1F]">/{record.alias}</span> has reached its maximum limit of{' '}
              <span className="font-mono font-semibold text-[#1D1D1F] tabular-nums">
                {record.maxClicks}
              </span>{' '}
              {record.maxClicks === 1 ? 'visit' : 'visits'} and is no longer redirecting.
            </p>
            <button
              type="button"
              onClick={onExit}
              className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0071E3] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0062C4]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={2} />
              <span>Return to SnapLink</span>
            </button>
          </div>
        )}

        {/* 3. Protected Link Password Unlock */}
        {record && requiresPassword && (
          <div>
            <div className="mb-4 text-center">
              <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0071E3]/[0.1] text-[#0071E3]">
                <Lock className="h-6 w-6" strokeWidth={2} />
              </div>
              <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                Protected Link
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[#6E6E73]">
                Enter the passcode to unlock <span className="font-mono text-[#1D1D1F]">/{record.alias}</span>.
              </p>
              {record.demoPasswordHint && (
                <p className="mt-2 inline-block rounded-lg bg-[#F5F5F7] px-2.5 py-1 font-mono text-[12px] text-[#6E6E73]">
                  Demo password: <span className="font-semibold text-[#1D1D1F]">{record.demoPasswordHint}</span>
                </p>
              )}
            </div>

            <form onSubmit={handleUnlock} className="space-y-3.5">
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (unlockError) setUnlockError(null);
                  }}
                  placeholder="Enter password"
                  autoFocus
                  className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7] pl-3.5 pr-10 text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6E73] hover:text-[#1D1D1F]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {unlockError && (
                <p role="alert" className="text-[12.5px] font-medium text-[#D70015]">
                  {unlockError}
                </p>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onExit}
                  className="flex h-10 flex-1 items-center justify-center rounded-xl border border-black/[0.1] bg-[#F5F5F7] text-[13px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isChecking}
                  className="flex h-10 flex-[1.5] items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] text-[13px] font-medium text-white transition-colors hover:bg-[#0062C4] disabled:opacity-60"
                >
                  <ShieldCheck className="h-4 w-4" strokeWidth={2} />
                  <span>{isChecking ? 'Verifying...' : 'Unlock & Continue'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 4. Valid / Unlocked Redirect Screen */}
        {record && canProceed && (
          <div className="text-center">
            <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#34C759]/[0.14] text-[#1D7F38]">
              <CheckCircle2 className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              Ready to Redirect
            </h1>
            <p className="mt-1.5 text-[13px] text-[#6E6E73]">
              Visit recorded ({loggedDevice === 'mobile' ? 'Mobile' : 'Desktop'} device logged)
            </p>

            <div className="mt-4 rounded-xl border border-black/[0.07] bg-[#F5F5F7] p-3.5 text-left">
              <div className="text-[11.5px] font-medium text-[#86868B]">Destination URL</div>
              <div className="mt-0.5 truncate font-mono text-[13px] font-medium text-[#1D1D1F]">
                {record.targetUrl}
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              <a
                href={record.targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0071E3] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#0062C4]"
              >
                <span>Continue to Destination</span>
                <ExternalLink className="h-4 w-4" strokeWidth={2} />
              </a>
              <button
                type="button"
                onClick={onExit}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-[#F5F5F7] px-4 text-[13px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} />
                <span>Back to SnapLink</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
