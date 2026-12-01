import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Monitor,
  MousePointerClick,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { LinkRecord, LinkStatus } from '../types/link';
import {
  extractCodeFromInput,
  formatCountdown,
  formatRelativeTime,
  formatTimestamp,
  getLinkStatus,
  getRecordShortUrl,
  getRemainingClicks,
  inspectTargetSafety,
} from '../utils/links';
import { StatusIndicator } from './StatusIndicator';

interface AnalyticsViewProps {
  links: LinkRecord[];
  selectedAlias: string | null;
  onSelectAlias: (alias: string) => void;
  onCopy: (text: string, label?: string) => void;
  onOpenQr: (record: LinkRecord) => void;
  onTestRedirect: (alias: string) => void;
  onSimulateVisit: (alias: string, device: 'mobile' | 'desktop') => void;
}

export function AnalyticsView({
  links,
  selectedAlias,
  onSelectAlias,
  onCopy,
  onOpenQr,
  onTestRedirect,
  onSimulateVisit,
}: AnalyticsViewProps) {
  const [searchQuery, setSearchQuery] = useState(selectedAlias ?? '');
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (selectedAlias) {
      setSearchQuery(selectedAlias);
    }
  }, [selectedAlias]);

  const activeRecord = useMemo(() => {
    const rawLower = searchQuery.trim().toLowerCase();
    const trimmed = extractCodeFromInput(searchQuery);
    if (!trimmed) {
      return selectedAlias
        ? links.find((l) => l.alias.toLowerCase() === selectedAlias.toLowerCase()) ?? links[0] ?? null
        : links[0] ?? null;
    }
    const byShortUrl = links.find((l) => l.shortUrl?.toLowerCase() === rawLower);
    if (byShortUrl) return byShortUrl;
    const exact = links.find((l) => l.alias.toLowerCase() === trimmed.toLowerCase());
    if (exact) return exact;
    return (
      links.find(
        (l) =>
          l.alias.toLowerCase().includes(trimmed.toLowerCase()) ||
          Boolean(l.shortUrl && l.shortUrl.toLowerCase().includes(rawLower))
      ) ?? null
    );
  }, [links, searchQuery, selectedAlias]);

  const handleSelectChip = (alias: string) => {
    setSearchQuery(alias);
    onSelectAlias(alias);
  };

  const handleCopyShort = () => {
    if (!activeRecord) return;
    onCopy(getRecordShortUrl(activeRecord), 'Copied to clipboard');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const status = activeRecord ? getLinkStatus(activeRecord, now) : null;
  const remainingClicks = activeRecord ? getRemainingClicks(activeRecord) : null;
  const safety = activeRecord ? inspectTargetSafety(activeRecord.targetUrl) : null;
  const totalClicks = activeRecord?.clicks ?? 0;
  const desktopClicks = activeRecord?.desktopClicks ?? 0;
  const mobileClicks = activeRecord?.mobileClicks ?? 0;
  const desktopPct = totalClicks > 0 ? Math.round((desktopClicks / totalClicks) * 100) : 0;
  const mobilePct = totalClicks > 0 ? 100 - desktopPct : 0;
  const isBlocked = status === LinkStatus.Expired || status === LinkStatus.LimitReached;

  return (
    <div className="mx-auto w-full max-w-[1120px] space-y-4">
      {/* BOX 1 & 2: Search Box + Quick-Select Chips Box */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* BOX 1: Search Short Code */}
        <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl lg:col-span-5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]"
                strokeWidth={1.9}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Inspect or peek short code..."
                aria-label="Inspect short code"
                className="h-10 w-full rounded-xl border border-black/[0.1] bg-[#F5F5F7]/85 pl-10 pr-4 font-mono text-[13px] text-[#1D1D1F] placeholder:font-sans placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none"
              />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="shrink-0 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-2 text-[12px] font-medium text-[#1D1D1F] hover:bg-black/[0.07]"
              >
                Clear
              </button>
            )}
          </div>
        </section>

        {/* BOX 2: Quick-Select Existing Links */}
        <section className="flex items-center rounded-2xl border border-black/[0.08] bg-white/90 p-4 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl lg:col-span-7">
          {links.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12px] font-medium text-[#86868B]">Links:</span>
              {links.map((item) => {
                const isSelected = activeRecord?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectChip(item.alias)}
                    className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border px-2.5 py-1 font-mono text-[12px] font-medium transition-colors ${
                      isSelected
                        ? 'border-[#0071E3] bg-[#0071E3] text-white'
                        : 'border-black/[0.08] bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.07]'
                    }`}
                  >
                    /{item.alias}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-[12.5px] text-[#86868B]">No links available to inspect</span>
          )}
        </section>
      </div>

      {activeRecord && status && safety ? (
        <div className="space-y-4">
          {/* BOX: Peek Before You Click Inspector */}
          <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0071E3]/10 text-[#0071E3]">
                  <Eye className="h-4 w-4" strokeWidth={2.1} />
                </span>
                <div>
                  <h2 className="text-[14.5px] font-semibold text-[#1D1D1F]">
                    Peek Before You Click
                  </h2>
                  <p className="text-[12px] text-[#6E6E73]">
                    Inspect destination safety, remaining clicks, and expiration before visiting /{activeRecord.alias}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] font-medium ${
                    safety.isHttps && safety.isCleanFormat
                      ? 'bg-[#34C759]/[0.12] text-[#1D7F38]'
                      : 'bg-[#FF9500]/[0.12] text-[#B25E00]'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2.1} />
                  <span>
                    {safety.protocol} · {safety.isCleanFormat ? 'Clean Format' : 'Check Host'}
                  </span>
                </span>
                <StatusIndicator status={status} compact />
              </div>
            </div>

            {/* Boxed Preview Metadata Grid */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              {/* Sub-Box 1: Destination Domain & URL */}
              <div className="rounded-xl border border-black/[0.07] bg-[#F5F5F7]/75 p-3.5 md:col-span-5">
                <div className="text-[11.5px] font-medium text-[#86868B]">Destination Domain</div>
                <div className="mt-1 truncate font-mono text-[14px] font-semibold text-[#1D1D1F]">
                  {safety.hostname}
                </div>
                <div className="mt-1 truncate text-[12px] text-[#6E6E73]" title={activeRecord.targetUrl}>
                  {activeRecord.targetUrl}
                </div>
              </div>

              {/* Sub-Box 2: Remaining Clicks & Expiration */}
              <div className="rounded-xl border border-black/[0.07] bg-[#F5F5F7]/75 p-3.5 md:col-span-4">
                <div className="text-[11.5px] font-medium text-[#86868B]">Availability</div>
                <div className="mt-1 text-[14px] font-semibold text-[#1D1D1F] tabular-nums">
                  {remainingClicks !== null && activeRecord.maxClicks !== null
                    ? `${remainingClicks} of ${activeRecord.maxClicks} clicks remaining`
                    : 'Unlimited clicks'}
                </div>
                <div className="mt-1 text-[12px] text-[#6E6E73] tabular-nums">
                  Expires: {formatCountdown(activeRecord.expiresAt, now)}
                </div>
              </div>

              {/* Sub-Box 3: Dedicated Action Buttons */}
              <div className="flex flex-col justify-center gap-2 rounded-xl border border-black/[0.07] bg-[#F5F5F7]/75 p-3.5 md:col-span-3">
                <button
                  type="button"
                  onClick={() => onTestRedirect(activeRecord.alias)}
                  className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0071E3] px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-[#0062C4]"
                >
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.1} />
                  <span>Open Link Now</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyShort}
                  className="flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-black/[0.09] bg-white px-3 text-[12.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.04]"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#1D7F38]" strokeWidth={2.4} />
                      <span>Copied Short Link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Copy Short Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {/* BOX 3: Link Identity & QR Quick Action Card */}
          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl sm:flex-row sm:items-center">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-mono text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                  /{activeRecord.alias}
                </h1>
                <StatusIndicator status={status} />
                {activeRecord.passwordHash && (status === LinkStatus.Expired || status === LinkStatus.LimitReached) && (
                  <span className="text-[12px] text-[#6E6E73]">· Password protected</span>
                )}
              </div>

              <div className="flex items-center gap-2 text-[13px] text-[#6E6E73]">
                <span className="shrink-0 text-[#86868B]">Target:</span>
                <a
                  href={activeRecord.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-medium text-[#0071E3] hover:underline"
                >
                  {activeRecord.targetUrl}
                </a>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenQr(activeRecord)}
                className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3.5 py-2 text-[12.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
              >
                <QrCode className="h-3.5 w-3.5" strokeWidth={2} />
                <span>QR Code</span>
              </button>
            </div>
          </section>

          {/* BOX 4A, 4B, 4C: Separate Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#6E6E73]">Total Clicks</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0071E3]/10 text-[#0071E3]">
                  <MousePointerClick className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
              </div>
              <div className="mt-2 font-mono text-[30px] font-semibold leading-none tracking-[-0.02em] text-[#1D1D1F] tabular-nums">
                {totalClicks.toLocaleString()}
                {activeRecord.maxClicks !== null && (
                  <span className="ml-1.5 text-[15px] font-medium text-[#86868B]">
                    / {activeRecord.maxClicks.toLocaleString()}
                  </span>
                )}
              </div>
              <div className="mt-2 text-[12px] text-[#86868B] tabular-nums">
                {remainingClicks !== null
                  ? `${remainingClicks} remaining · Created ${formatRelativeTime(activeRecord.createdAt, now)}`
                  : `Created ${formatRelativeTime(activeRecord.createdAt, now)}`}
              </div>
            </section>

            <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#6E6E73]">Last Clicked</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#34C759]/12 text-[#1D7F38]">
                  <Clock className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
              </div>
              <div className="mt-2 text-[20px] font-semibold leading-tight text-[#1D1D1F] tabular-nums">
                {activeRecord.lastClickedAt
                  ? formatRelativeTime(activeRecord.lastClickedAt, now)
                  : 'No visits yet'}
              </div>
              <div className="mt-2 text-[12px] text-[#86868B] tabular-nums">
                {activeRecord.lastClickedAt
                  ? formatTimestamp(activeRecord.lastClickedAt)
                  : 'Awaiting first click'}
              </div>
            </section>

            <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#6E6E73]">Expiration</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF9500]/12 text-[#B25E00]">
                  <Clock className="h-3.5 w-3.5" strokeWidth={2.1} />
                </span>
              </div>
              <div className="mt-2 text-[20px] font-semibold leading-tight text-[#1D1D1F] tabular-nums">
                {formatCountdown(activeRecord.expiresAt, now)}
              </div>
              <div className="mt-2 text-[12px] text-[#86868B] tabular-nums">
                {activeRecord.expiresAt
                  ? `TTL: ${activeRecord.ttlLabel} · ${formatTimestamp(activeRecord.expiresAt)}`
                  : 'Permanent link'}
              </div>
            </section>
          </div>

          {/* BOX 5: Device Breakdown Card */}
          <section className="rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-[14.5px] font-semibold text-[#1D1D1F]">Device Breakdown</h2>
                <p className="text-[12px] text-[#6E6E73]">
                  Desktop vs. Mobile distribution across recorded visits
                </p>
              </div>

              {!isBlocked && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSimulateVisit(activeRecord.alias, 'desktop')}
                    className="rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-2.5 py-1 text-[11.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                  >
                    +1 Desktop Visit
                  </button>
                  <button
                    type="button"
                    onClick={() => onSimulateVisit(activeRecord.alias, 'mobile')}
                    className="rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-2.5 py-1 text-[11.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                  >
                    +1 Mobile Visit
                  </button>
                </div>
              )}
            </div>

            {/* Dual-color progress bar */}
            <div
              className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-black/[0.06]"
              role="img"
              aria-label={`Desktop ${desktopPct}%, Mobile ${mobilePct}%`}
            >
              {totalClicks > 0 && (
                <>
                  <div
                    style={{ width: `${desktopPct}%` }}
                    className="h-full bg-[#0071E3] transition-[width] duration-300"
                  />
                  <div
                    style={{ width: `${mobilePct}%` }}
                    className="h-full bg-[#34C759] transition-[width] duration-300"
                  />
                </>
              )}
            </div>

            {/* Boxed Desktop & Mobile Sub-Metrics */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F5F5F7]/75 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0071E3]/10 text-[#0071E3]">
                    <Monitor className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div>
                    <div className="text-[13px] font-medium text-[#1D1D1F]">Desktop</div>
                    <div className="text-[11.5px] text-[#6E6E73]">macOS, Windows, Linux</div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-[15px] font-semibold text-[#1D1D1F]">
                    {desktopClicks.toLocaleString()}
                  </div>
                  <div className="text-[11.5px] text-[#0071E3]">{desktopPct}%</div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-black/[0.06] bg-[#F5F5F7]/75 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#34C759]/12 text-[#1D7F38]">
                    <Smartphone className="h-4 w-4" strokeWidth={2} />
                  </span>
                  <div>
                    <div className="text-[13px] font-medium text-[#1D1D1F]">Mobile</div>
                    <div className="text-[11.5px] text-[#6E6E73]">iOS, Android, Tablets</div>
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-[15px] font-semibold text-[#1D1D1F]">
                    {mobileClicks.toLocaleString()}
                  </div>
                  <div className="text-[11.5px] text-[#1D7F38]">{mobilePct}%</div>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="rounded-2xl border border-black/[0.08] bg-white/90 px-6 py-12 text-center shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F5F5F7] text-[#6E6E73]">
            <BarChart3 className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <h2 className="text-[15px] font-semibold text-[#1D1D1F]">
            {links.length === 0 ? 'No links created yet' : `No link matches “${searchQuery.trim()}”`}
          </h2>
          <p className="mt-1 text-[13px] text-[#6E6E73]">
            {links.length === 0
              ? 'Create your first short link in the Shorten tab to view analytics.'
              : 'Check the short code or pick an existing link from the list above.'}
          </p>
        </div>
      )}
    </div>
  );
}
