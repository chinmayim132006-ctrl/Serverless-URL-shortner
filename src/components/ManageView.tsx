import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FolderKanban,
  QrCode,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { FilterMode, LinkRecord, LinkStatus } from '../types/link';
import { formatCountdown, getLinkStatus, getRecordShortUrl } from '../utils/links';
import { StatusIndicator } from './StatusIndicator';

interface ManageViewProps {
  links: LinkRecord[];
  onCopy: (text: string, label?: string) => void;
  onOpenQr: (record: LinkRecord) => void;
  onViewStats: (alias: string) => void;
  onRequestDelete: (record: LinkRecord) => void;
  onTestRedirect: (alias: string) => void;
  onResetDemo: () => void;
}

const FILTERS: { id: FilterMode; label: string }[] = [
  { id: FilterMode.All, label: 'All' },
  { id: FilterMode.Active, label: 'Active' },
  { id: FilterMode.Locked, label: 'Locked' },
  { id: FilterMode.Expired, label: 'Expired' },
];

export function ManageView({
  links,
  onCopy,
  onOpenQr,
  onViewStats,
  onRequestDelete,
  onTestRedirect,
  onResetDemo,
}: ManageViewProps) {
  const [filter, setFilter] = useState<FilterMode>(FilterMode.All);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const counts = useMemo(() => {
    const tally = {
      [FilterMode.All]: links.length,
      [FilterMode.Active]: 0,
      [FilterMode.Locked]: 0,
      [FilterMode.Expired]: 0,
    };
    for (const item of links) {
      const status = getLinkStatus(item, now);
      if (status === LinkStatus.Active) tally[FilterMode.Active] += 1;
      else if (status === LinkStatus.Locked) tally[FilterMode.Locked] += 1;
      else if (status === LinkStatus.Expired || status === LinkStatus.LimitReached) {
        tally[FilterMode.Expired] += 1;
      }
    }
    return tally;
  }, [links, now]);

  const filteredLinks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return links.filter((item) => {
      const status = getLinkStatus(item, now);
      if (filter === FilterMode.Active && status !== LinkStatus.Active) return false;
      if (filter === FilterMode.Locked && status !== LinkStatus.Locked) return false;
      if (
        filter === FilterMode.Expired &&
        status !== LinkStatus.Expired &&
        status !== LinkStatus.LimitReached
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.alias.toLowerCase().includes(q) ||
        item.targetUrl.toLowerCase().includes(q) ||
        Boolean(item.shortUrl && item.shortUrl.toLowerCase().includes(q))
      );
    });
  }, [links, filter, query, now]);

  const handleCopyCard = (record: LinkRecord) => {
    onCopy(getRecordShortUrl(record), 'Copied to clipboard');
    setCopiedId(record.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === record.id ? null : prev));
    }, 1500);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-4">
      {/* Top Boxed Filter & Search Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* BOX 1: Status Filter Pills Card */}
        <section className="flex items-center rounded-2xl border border-black/[0.08] bg-white/90 p-3.5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl md:col-span-7">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter links by status">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                    active
                      ? 'bg-[#1D1D1F] text-white'
                      : 'bg-[#F5F5F7] text-[#6E6E73] hover:bg-black/[0.07] hover:text-[#1D1D1F]'
                  }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-white/75' : 'text-[#86868B]'
                    }`}
                  >
                    {counts[f.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BOX 2: Search & Demo Reset Card */}
        <section className="flex items-center gap-2 rounded-2xl border border-black/[0.08] bg-white/90 p-3.5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl md:col-span-5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#86868B]"
              strokeWidth={1.9}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter alias or URL..."
              aria-label="Filter links"
              className="h-9 w-full rounded-xl border border-black/[0.08] bg-[#F5F5F7] pl-8.5 pr-3 text-[12.5px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0071E3] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onResetDemo}
            title="Restore default demo links"
            className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 text-[12px] font-medium text-[#6E6E73] transition-colors hover:bg-black/[0.07] hover:text-[#1D1D1F]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
            <span className="hidden sm:inline">Reset Demo</span>
          </button>
        </section>
      </div>

      {/* Bounded Scrollable List of Separate Link Cards */}
      <div className="macos-scroll max-h-[calc(100vh-230px)] space-y-3 overflow-y-auto pr-0.5">
        {filteredLinks.length > 0 ? (
          filteredLinks.map((record) => {
            const status = getLinkStatus(record, now);
            const isCopied = copiedId === record.id;

            return (
              <article
                key={record.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-black/[0.08] bg-white/90 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] backdrop-blur-xl transition-colors hover:bg-white sm:flex-row sm:items-center"
              >
                {/* Left Identity & Target Box */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-[15px] font-semibold text-[#1D1D1F]">
                      /{record.alias}
                    </span>
                    <StatusIndicator status={status} compact />
                    <span className="text-[12px] font-medium text-[#6E6E73] tabular-nums">
                      {record.maxClicks !== null
                        ? `${record.clicks.toLocaleString()} / ${record.maxClicks.toLocaleString()} clicks`
                        : `${record.clicks.toLocaleString()} ${record.clicks === 1 ? 'click' : 'clicks'}`}
                    </span>
                    <span className="text-[12px] text-[#86868B] tabular-nums">
                      · {formatCountdown(record.expiresAt, now)}
                    </span>
                  </div>

                  <p className="truncate text-[13px] text-[#6E6E73]" title={record.targetUrl}>
                    {record.targetUrl}
                  </p>
                </div>

                {/* Quick Action Buttons */}
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopyCard(record)}
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#1D7F38]" strokeWidth={2.4} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenQr(record)}
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                  >
                    <QrCode className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewStats(record.alias)}
                    className="flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-[#0071E3]" strokeWidth={2} />
                    <span>View Stats</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onTestRedirect(record.alias)}
                    title="Open short link"
                    aria-label={`Open ${record.alias}`}
                    className="flex items-center justify-center rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-2 text-[#1D1D1F] transition-colors hover:bg-black/[0.07]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onRequestDelete(record)}
                    title="Delete short link"
                    aria-label={`Delete ${record.alias}`}
                    className="flex items-center justify-center rounded-xl border border-black/[0.08] bg-[#F5F5F7] p-2 text-[#D70015] transition-colors hover:bg-[#FF3B30]/[0.1]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <div className="rounded-2xl border border-black/[0.08] bg-white/90 px-6 py-12 text-center shadow-[0_2px_14px_rgba(0,0,0,0.03)] backdrop-blur-xl">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#F5F5F7] text-[#6E6E73]">
              <FolderKanban className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <h2 className="text-[15px] font-semibold text-[#1D1D1F]">No matching links</h2>
            <p className="mt-1 text-[13px] text-[#6E6E73]">
              Try switching status filters or creating a new short link.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
