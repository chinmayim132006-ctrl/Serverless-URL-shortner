import { useEffect, useMemo, useState, FormEvent } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Globe,
  Link2,
  Lock,
  Maximize2,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { LinkRecord, TtlOption } from '../types/link';
import {
  TTL_OPTIONS,
  buildDisplayShortPath,
  formatCountdown,
  getLinkStatus,
  getRecordShortUrl,
  getRecordShortUrlParts,
  getRemainingClicks,
  normalizeUrl,
  validateAlias,
} from '../utils/links';
import { StatusIndicator } from './StatusIndicator';

const CLICK_LIMIT_PRESETS: { value: string; label: string }[] = [
  { value: 'unlimited', label: 'Unlimited' },
  { value: '1', label: '1 click (Burn after reading)' },
  { value: '3', label: '3 clicks' },
  { value: '5', label: '5 clicks' },
  { value: '10', label: '10 clicks' },
  { value: 'custom', label: 'Custom limit...' },
];

interface ShortenViewProps {
  links: LinkRecord[];
  latestCreated: LinkRecord | null;
  onCreateLink: (params: {
    targetUrl: string;
    customAlias: string;
    ttlOption: TtlOption;
    maxClicks: number | null;
    password: string;
  }) => Promise<LinkRecord>;
  onCreated: (record: LinkRecord) => void;
  onCopy: (text: string, label?: string) => void;
  onOpenQr: (record: LinkRecord) => void;
  onTestCode: (code: string) => void;
}

export function ShortenView({
  links,
  latestCreated,
  onCreateLink,
  onCreated,
  onCopy,
  onOpenQr,
  onTestCode,
}: ShortenViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [aliasInput, setAliasInput] = useState('');
  const [ttlOption, setTtlOption] = useState<TtlOption>(TtlOption.Never);
  const [clickLimitMode, setClickLimitMode] = useState<string>('unlimited');
  const [customClickLimit, setCustomClickLimit] = useState<string>('2');
  const [enablePassword, setEnablePassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittedError, setSubmittedError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [outputQrUrl, setOutputQrUrl] = useState<string | null>(null);
  const [copiedOutput, setCopiedOutput] = useState(false);

  const existingAliases = useMemo(() => links.map((l) => l.alias), [links]);

  const liveAliasError = useMemo(() => {
    if (!aliasInput.trim()) return null;
    return validateAlias(aliasInput, existingAliases);
  }, [aliasInput, existingAliases]);

  const urlNormalizedPreview = useMemo(() => {
    if (!urlInput.trim()) return null;
    return normalizeUrl(urlInput);
  }, [urlInput]);

  const selectedTtlMeta = useMemo(
    () => TTL_OPTIONS.find((t) => t.value === ttlOption) ?? TTL_OPTIONS[0],
    [ttlOption]
  );

  const resolvedMaxClicks = useMemo<number | null>(() => {
    if (clickLimitMode === 'unlimited') return null;
    if (clickLimitMode === 'custom') {
      const parsed = Number.parseInt(customClickLimit, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
    const parsed = Number.parseInt(clickLimitMode, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [clickLimitMode, customClickLimit]);

  // Keep inline QR code synced for the generated output box
  useEffect(() => {
    if (!latestCreated) {
      setOutputQrUrl(null);
      return;
    }
    const shortUrl = getRecordShortUrl(latestCreated);
    QRCode.toDataURL(shortUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#1D1D1F', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => setOutputQrUrl(url))
      .catch(() => setOutputQrUrl(null));
  }, [latestCreated]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittedError(null);

    const normalized = normalizeUrl(urlInput);
    if (!normalized.url) {
      setSubmittedError(normalized.error ?? 'Please enter a valid destination URL.');
      return;
    }

    const aliasErr = validateAlias(aliasInput, existingAliases);
    if (aliasErr) {
      setSubmittedError(aliasErr);
      return;
    }

    if (clickLimitMode === 'custom') {
      const parsedLimit = Number.parseInt(customClickLimit, 10);
      if (!Number.isFinite(parsedLimit) || parsedLimit < 1) {
        setSubmittedError('Enter a valid positive click limit (minimum 1).');
        return;
      }
    }

    if (enablePassword && !passwordInput.trim()) {
      setSubmittedError('Enter a password or turn off password protection.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await onCreateLink({
        targetUrl: normalized.url,
        customAlias: aliasInput.trim(),
        ttlOption,
        maxClicks: resolvedMaxClicks,
        password: enablePassword ? passwordInput : '',
      });

      setUrlInput('');
      setAliasInput('');
      setTtlOption(TtlOption.Never);
      setClickLimitMode('unlimited');
      setCustomClickLimit('2');
      setEnablePassword(false);
      setPasswordInput('');
      setShowPassword(false);
      onCreated(created);
    } catch (err) {
      setSubmittedError(
        err instanceof Error ? err.message : 'Unable to create short link. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyOutput = () => {
    if (!latestCreated) return;
    onCopy(getRecordShortUrl(latestCreated), 'Copied to clipboard');
    setCopiedOutput(true);
    window.setTimeout(() => setCopiedOutput(false), 1500);
  };

  const handleDownloadOutputQr = () => {
    if (!outputQrUrl || !latestCreated) return;
    const link = document.createElement('a');
    link.href = outputQrUrl;
    link.download = `snaplink-${latestCreated.alias}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const previewAlias = aliasInput.trim() || 'auto-6ch';
  const isAliasAvailable = aliasInput.trim().length >= 3 && !liveAliasError;
  const outputStatus = latestCreated ? getLinkStatus(latestCreated) : null;
  const outputRemaining = latestCreated ? getRemainingClicks(latestCreated) : null;
  const outputUrlParts = latestCreated ? getRecordShortUrlParts(latestCreated) : null;

  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-col gap-4">
      {/* PRIMARY FORM: Box-to-Box Input Modules */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* BOX 1: Destination URL */}
        <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
          <div className="mb-3 flex items-center justify-between">
            <label htmlFor="destination-url" className="flex items-center gap-2 text-[13.5px] font-semibold text-[#1D1D1F]">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0071E3]/10 text-[#0071E3]">
                <Globe className="h-3.5 w-3.5" strokeWidth={2.1} />
              </span>
              <span>Destination URL</span>
            </label>
            <span className="text-[11.5px] font-medium text-[#86868B]">Required</span>
          </div>

          <div className="relative">
            <input
              id="destination-url"
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (submittedError) setSubmittedError(null);
              }}
              placeholder="https://cloud.google.com/run/docs"
              className="h-11 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7]/85 pl-3.5 pr-9 text-[14px] text-[#1D1D1F] placeholder:text-[#86868B] transition-colors focus:border-[#0071E3] focus:bg-white focus:outline-none"
            />
            {urlInput && (
              <button
                type="button"
                onClick={() => setUrlInput('')}
                aria-label="Clear URL"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#86868B] hover:bg-black/[0.06] hover:text-[#1D1D1F]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>

          {urlInput.trim() && urlNormalizedPreview?.url && !/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(urlInput.trim()) && (
            <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-black/[0.06] bg-[#F5F5F7] px-3 py-1.5 text-[12px] text-[#6E6E73]">
              <span>Auto-protocol:</span>
              <span className="truncate font-mono text-[#1D1D1F]">{urlNormalizedPreview.url}</span>
            </div>
          )}
        </section>

        {/* BOX 2 & BOX 3: Custom Alias + Expiration (TTL) Side-by-Side Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* BOX 2: Custom Alias */}
          <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <label htmlFor="custom-alias" className="flex items-center gap-2 text-[13.5px] font-semibold text-[#1D1D1F]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#1D1D1F]">
                  <Link2 className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
                <span>Custom Alias</span>
              </label>
              {isAliasAvailable ? (
                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#1D7F38]">
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                  Available
                </span>
              ) : (
                <span className="text-[11.5px] text-[#86868B]">Optional</span>
              )}
            </div>

            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-[13px] text-[#86868B]">
                /
              </span>
              <input
                id="custom-alias"
                type="text"
                value={aliasInput}
                onChange={(e) => {
                  setAliasInput(e.target.value);
                  if (submittedError) setSubmittedError(null);
                }}
                maxLength={20}
                placeholder="my-cloud-link"
                className={`h-10 w-full rounded-xl border bg-[#F5F5F7]/85 pl-7 pr-3 font-mono text-[13px] text-[#1D1D1F] placeholder:font-sans placeholder:text-[#86868B] transition-colors focus:bg-white focus:outline-none ${
                  liveAliasError
                    ? 'border-[#FF3B30] focus:border-[#FF3B30]'
                    : 'border-black/[0.1] focus:border-[#0071E3]'
                }`}
              />
            </div>

            {liveAliasError && (
              <p className="mt-2 text-[11.5px] font-medium text-[#D70015]">{liveAliasError}</p>
            )}
          </section>

          {/* BOX 3: Link Expiration (TTL) */}
          <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <label htmlFor="ttl-select" className="flex items-center gap-2 text-[13.5px] font-semibold text-[#1D1D1F]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F5F5F7] text-[#1D1D1F]">
                  <Clock className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
                <span>Expiration (TTL)</span>
              </label>
              <span className="text-[11.5px] text-[#86868B]">{selectedTtlMeta.shortLabel}</span>
            </div>

            <div className="relative">
              <select
                id="ttl-select"
                value={ttlOption}
                onChange={(e) => setTtlOption(e.target.value as TtlOption)}
                className="h-10 w-full appearance-none rounded-xl border border-black/[0.1] bg-[#F5F5F7]/85 pl-3.5 pr-8 text-[13px] font-medium text-[#1D1D1F] transition-colors focus:border-[#0071E3] focus:bg-white focus:outline-none"
              >
                {TTL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-[#86868B]">
                ▾
              </span>
            </div>

          </section>
        </div>

        {/* BOX 4 & BOX 5: Password Protection + Click Limit Side-by-Side Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* BOX 4: Password Protection */}
          <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FF9500]/12 text-[#B25E00]">
                  <Lock className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
                <div>
                  <div className="text-[13.5px] font-semibold text-[#1D1D1F]">Password Lock</div>
                  <div className="text-[11.5px] text-[#6E6E73]">SHA-256 passcode gate</div>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={enablePassword}
                aria-label="Toggle password protection"
                onClick={() => {
                  setEnablePassword((prev) => !prev);
                  if (submittedError) setSubmittedError(null);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3] ${
                  enablePassword ? 'bg-[#34C759]' : 'bg-black/[0.16]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    enablePassword ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            {enablePassword ? (
              <div className="mt-3 border-t border-black/[0.06] pt-3">
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (submittedError) setSubmittedError(null);
                    }}
                    placeholder="Enter link passcode"
                    className="h-10 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7]/85 pl-3.5 pr-10 text-[13px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6E6E73] hover:text-[#1D1D1F]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" strokeWidth={1.8} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={1.8} />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-[11.5px] text-[#86868B]">
                Optional · visitors redirect immediately
              </p>
            )}
          </section>

          {/* BOX 5: Click Limit (Burn After N Clicks) */}
          <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between">
              <label htmlFor="click-limit-select" className="flex items-center gap-2 text-[13.5px] font-semibold text-[#1D1D1F]">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF3B30]/10 text-[#D70015]">
                  <Flame className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
                <span>Click Limit</span>
              </label>
              <span className="text-[11.5px] text-[#86868B] tabular-nums">
                {resolvedMaxClicks !== null ? `Max ${resolvedMaxClicks}` : 'Unlimited'}
              </span>
            </div>

            <div className="relative">
              <select
                id="click-limit-select"
                value={clickLimitMode}
                onChange={(e) => {
                  setClickLimitMode(e.target.value);
                  if (submittedError) setSubmittedError(null);
                }}
                className="h-10 w-full appearance-none rounded-xl border border-black/[0.1] bg-[#F5F5F7]/85 pl-3.5 pr-8 text-[13px] font-medium text-[#1D1D1F] transition-colors focus:border-[#0071E3] focus:bg-white focus:outline-none"
              >
                {CLICK_LIMIT_PRESETS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-[#86868B]">
                ▾
              </span>
            </div>

            {clickLimitMode === 'custom' ? (
              <div className="mt-2.5">
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={customClickLimit}
                  onChange={(e) => {
                    setCustomClickLimit(e.target.value);
                    if (submittedError) setSubmittedError(null);
                  }}
                  aria-label="Custom maximum clicks"
                  placeholder="Enter max clicks (e.g. 15)"
                  className="h-9 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7]/85 px-3 font-mono text-[12.5px] text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
              <p className="mt-2 text-[11.5px] text-[#86868B]">
                Burn link automatically after N clicks
              </p>
            )}
          </section>
        </div>

        {/* Validation Error Box */}
        {submittedError && (
          <div
            role="alert"
            className="rounded-2xl border border-[#FF3B30]/30 bg-[#FF3B30]/[0.07] px-4 py-3 text-[12.5px] font-medium text-[#D70015]"
          >
            {submittedError}
          </div>
        )}

        {/* BOX 6: Generate Action Card */}
        <section className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-black/[0.08] bg-white/90 p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl sm:flex-row sm:items-center sm:px-5">
          <div className="min-w-0">
            <div className="truncate font-mono text-[12.5px] font-medium text-[#1D1D1F]">
              {buildDisplayShortPath(previewAlias)}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0071E3] px-5 text-[13.5px] font-medium text-white shadow-[0_2px_10px_rgba(0,113,227,0.28)] transition-all hover:bg-[#0062C4] active:scale-[0.98] disabled:opacity-60"
          >
            <Link2 className="h-4 w-4" strokeWidth={2.2} />
            <span>{isSubmitting ? 'Creating...' : 'Create Short Link'}</span>
          </button>
        </section>
      </form>

      {/* BELOW FORM: Box-to-Box Output & Demo Flow Cards */}
      <aside className="space-y-4">
        {/* BOX 7: Generated Short Link & QR Code Output Card */}
        <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
          <div className="mb-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0071E3]/10 text-[#0071E3]">
                <QrCode className="h-3.5 w-3.5" strokeWidth={2.1} />
              </span>
              <h2 className="text-[13.5px] font-semibold text-[#1D1D1F]">Generated Output</h2>
            </div>
            {latestCreated && outputStatus ? (
              <StatusIndicator status={outputStatus} compact />
            ) : (
              <span className="text-[11.5px] text-[#86868B]">Ready</span>
            )}
          </div>

          {latestCreated && outputUrlParts ? (
            <div className="space-y-3.5">
              {/* Copy URL Box */}
              <div className="flex items-center gap-2 rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-1.5 pl-3">
                <a
                  href={outputUrlParts.fullUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Open ${outputUrlParts.fullUrl}`}
                  className="flex min-w-0 flex-1 items-center font-mono text-[12.5px] font-medium hover:opacity-80"
                >
                  <span className="truncate text-[#6E6E73]">{outputUrlParts.origin}</span>
                  <span className="shrink-0 font-semibold text-[#0071E3]">{outputUrlParts.path}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyOutput}
                  className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#0071E3] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#0062C4]"
                >
                  {copiedOutput ? (
                    <>
                      <Check className="h-3.5 w-3.5" strokeWidth={2.4} />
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

              {/* QR + Metadata Split Box */}
              <div className="flex items-center gap-4 rounded-xl border border-black/[0.06] bg-[#F5F5F7]/70 p-3.5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/[0.06] bg-white p-1.5">
                  {outputQrUrl ? (
                    <img
                      src={outputQrUrl}
                      alt={`QR code for ${latestCreated.alias}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="h-full w-full rounded-lg bg-black/[0.05]" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="truncate text-[12.5px] font-medium text-[#1D1D1F]">
                    /{latestCreated.alias}
                  </div>
                  <div className="truncate text-[11.5px] text-[#6E6E73]" title={latestCreated.targetUrl}>
                    {latestCreated.targetUrl}
                  </div>
                  <div className="text-[11.5px] text-[#86868B] tabular-nums">
                    {formatCountdown(latestCreated.expiresAt)}
                    {outputRemaining !== null && latestCreated.maxClicks !== null
                      ? ` · ${outputRemaining}/${latestCreated.maxClicks} left`
                      : ''}
                  </div>
                </div>
              </div>

              {/* Output Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadOutputQr}
                  disabled={!outputQrUrl}
                  className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-2.5 py-2 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5 text-[#0071E3]" strokeWidth={2} />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQr(latestCreated)}
                  className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-2.5 py-2 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                >
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTestCode(latestCreated.alias)}
                  className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1D1D1F] px-2.5 py-2 text-[12px] font-medium text-white transition-colors hover:bg-black"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Open</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-black/[0.12] bg-[#F5F5F7]/60 p-5 text-center">
              <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#0071E3] shadow-2xs">
                <QrCode className="h-5 w-5" strokeWidth={1.9} />
              </div>
              <div className="text-[13px] font-medium text-[#1D1D1F]">
                Short Link & QR Output
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#6E6E73]">
                Submit a destination URL to generate your copyable short link and downloadable PNG QR code here.
              </p>
            </div>
          )}
        </section>

      </aside>
    </div>
  );
}
