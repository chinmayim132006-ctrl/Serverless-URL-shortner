import { DeviceType, LinkRecord, LinkStatus, TtlOption } from '../types/link';

export const TTL_OPTIONS: { value: TtlOption; label: string; shortLabel: string; ms: number | null }[] = [
  { value: TtlOption.Never, label: 'Never expires', shortLabel: 'Never', ms: null },
  { value: TtlOption.OneMinute, label: '1 Minute (Live Demo)', shortLabel: '1 Minute', ms: 60 * 1000 },
  { value: TtlOption.OneHour, label: '1 Hour', shortLabel: '1 Hour', ms: 60 * 60 * 1000 },
  { value: TtlOption.TwentyFourHours, label: '24 Hours', shortLabel: '24 Hours', ms: 24 * 60 * 60 * 1000 },
  { value: TtlOption.SevenDays, label: '7 Days', shortLabel: '7 Days', ms: 7 * 24 * 60 * 60 * 1000 },
];

export const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;

export const RESERVED_ALIASES = new Set([
  'api',
  'src',
  'assets',
  'dist',
  'public',
  'node_modules',
  'health',
  's',
]);

const SHORT_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

export function generateRandomAlias(length = 6): string {
  let result = '';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      result += SHORT_ALPHABET[bytes[i] % SHORT_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      result += SHORT_ALPHABET[Math.floor(Math.random() * SHORT_ALPHABET.length)];
    }
  }
  return result;
}

export function normalizeUrl(raw: string): { url: string | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { url: null, error: 'Destination URL is required.' };
  }

  const hasProtocol = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
  const candidate = hasProtocol ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { url: null, error: 'Only http:// and https:// links are supported.' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      if (parsed.hostname !== 'localhost') {
        return { url: null, error: 'Enter a valid domain (e.g. cloud.google.com).' };
      }
    }
    return { url: parsed.toString() };
  } catch {
    return { url: null, error: 'Enter a valid web address.' };
  }
}

export function validateAlias(alias: string, existingAliases: string[]): string | null {
  const trimmed = alias.trim();
  if (!trimmed) {
    return null; // Optional field
  }
  if (trimmed.length < 3 || trimmed.length > 20) {
    return 'Alias must be between 3 and 20 characters.';
  }
  if (!ALIAS_REGEX.test(trimmed)) {
    return 'Use only letters, numbers, hyphens (-), or underscores (_).';
  }
  const normalized = trimmed.toLowerCase();
  if (RESERVED_ALIASES.has(normalized)) {
    return `"${trimmed}" is reserved. Choose another alias.`;
  }
  if (existingAliases.some((a) => a.toLowerCase() === normalized)) {
    return `"${trimmed}" is already taken. Choose another alias.`;
  }
  return null;
}

export function getTtlMeta(option: TtlOption) {
  return TTL_OPTIONS.find((item) => item.value === option) ?? TTL_OPTIONS[0];
}

export function isLinkLimitReached(record: LinkRecord): boolean {
  return record.maxClicks !== null && record.maxClicks !== undefined && record.clicks >= record.maxClicks;
}

export function getRemainingClicks(record: LinkRecord): number | null {
  if (record.maxClicks === null || record.maxClicks === undefined) return null;
  return Math.max(0, record.maxClicks - record.clicks);
}

export function inspectTargetSafety(targetUrl: string): {
  hostname: string;
  protocol: 'HTTPS' | 'HTTP';
  isHttps: boolean;
  isCleanFormat: boolean;
} {
  try {
    const parsed = new URL(targetUrl);
    const isHttps = parsed.protocol === 'https:';
    const hasSuspiciousAuth = Boolean(parsed.username || parsed.password);
    const isIpHost = /^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname);
    return {
      hostname: parsed.hostname,
      protocol: isHttps ? 'HTTPS' : 'HTTP',
      isHttps,
      isCleanFormat: !hasSuspiciousAuth && !isIpHost,
    };
  } catch {
    return {
      hostname: targetUrl,
      protocol: 'HTTP',
      isHttps: false,
      isCleanFormat: false,
    };
  }
}

export function getLinkStatus(record: LinkRecord, now = Date.now()): LinkStatus {
  if (record.expiresAt !== null && now >= record.expiresAt) {
    return LinkStatus.Expired;
  }
  if (isLinkLimitReached(record)) {
    return LinkStatus.LimitReached;
  }
  if (record.passwordHash) {
    return LinkStatus.Locked;
  }
  return LinkStatus.Active;
}

export function isLinkExpired(record: LinkRecord, now = Date.now()): boolean {
  return record.expiresAt !== null && now >= record.expiresAt;
}

export function buildShortUrl(alias: string): string {
  const encoded = encodeURIComponent(alias);
  if (typeof window === 'undefined') {
    return `/${encoded}`;
  }
  return `${window.location.origin}/${encoded}`;
}

export function getRecordShortUrl(record: Pick<LinkRecord, 'alias' | 'shortUrl'>): string {
  return record.shortUrl || buildShortUrl(record.alias);
}

export function getShortUrlParts(alias: string): { origin: string; path: string; fullUrl: string } {
  const path = `/${alias}`;
  if (typeof window === 'undefined') {
    return { origin: '', path, fullUrl: `/${encodeURIComponent(alias)}` };
  }
  return {
    origin: window.location.origin,
    path,
    fullUrl: buildShortUrl(alias),
  };
}

export function getRecordShortUrlParts(
  record: Pick<LinkRecord, 'alias' | 'shortUrl'>
): { origin: string; path: string; fullUrl: string } {
  if (record.shortUrl) {
    try {
      const parsed = new URL(record.shortUrl);
      return {
        origin: parsed.origin,
        path: parsed.pathname,
        fullUrl: record.shortUrl,
      };
    } catch {
      // Fallback below
    }
  }
  return getShortUrlParts(record.alias);
}

export function buildDisplayShortPath(alias: string): string {
  return `/${alias}`;
}

export function extractCodeFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Support full URLs pasted into search / test boxes
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const queryS = parsed.searchParams.get('s');
      if (queryS && queryS.trim()) return queryS.trim();
      const pathname = parsed.pathname.replace(/^\/+|\/+$/g, '');
      if (pathname.startsWith('s/')) {
        return decodeURIComponent(pathname.slice(2)).split('/')[0] || '';
      }
      if (pathname) {
        return decodeURIComponent(pathname.split('/')[0]);
      }
    } catch {
      // Fall through to string parsing
    }
  }

  return trimmed
    .replace(/^.*(?:\?s=|#\/s\/|\/s\/)/, '')
    .replace(/^\/+|\/+$/g, '')
    .split(/[/?#]/)[0];
}

export function extractRouteShortCode(): string | null {
  if (typeof window === 'undefined') return null;

  const searchParams = new URLSearchParams(window.location.search);
  const queryCode = searchParams.get('s');
  if (queryCode && queryCode.trim()) {
    return queryCode.trim();
  }

  const hash = window.location.hash;
  if (hash.startsWith('#/s/')) {
    const code = decodeURIComponent(hash.slice(4)).split(/[/?#]/)[0];
    if (code) return code;
  }

  const path = window.location.pathname;
  if (path.startsWith('/s/')) {
    const code = decodeURIComponent(path.slice(3)).split('/')[0];
    if (code) return code;
  }

  const trimmedPath = path.replace(/^\/+|\/+$/g, '');
  if (
    trimmedPath &&
    !trimmedPath.includes('/') &&
    ALIAS_REGEX.test(trimmedPath) &&
    !RESERVED_ALIASES.has(trimmedPath.toLowerCase())
  ) {
    return decodeURIComponent(trimmedPath);
  }

  return null;
}

export function detectDeviceType(): DeviceType {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua);
  if (isMobileUa) return 'mobile';
  if (typeof window !== 'undefined' && window.innerWidth <= 768) {
    return 'mobile';
  }
  return 'desktop';
}

export function formatTimestamp(ts: number | null): string {
  if (!ts) return 'Never';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function formatRelativeTime(ts: number | null, now = Date.now()): string {
  if (!ts) return 'Never';
  const diffMs = ts - now;
  const absMs = Math.abs(diffMs);

  if (absMs < 10_000) return diffMs >= 0 ? 'in a few seconds' : 'just now';

  const seconds = Math.floor(absMs / 1000);
  if (seconds < 60) {
    return diffMs >= 0 ? `in ${seconds}s` : `${seconds}s ago`;
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return diffMs >= 0 ? `in ${minutes}m` : `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return diffMs >= 0 ? `in ${hours}h` : `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  return diffMs >= 0 ? `in ${days}d` : `${days}d ago`;
}

export function formatCountdown(expiresAt: number | null, now = Date.now()): string {
  if (expiresAt === null) return 'Never';
  const remaining = expiresAt - now;
  if (remaining <= 0) {
    return `Expired ${formatRelativeTime(expiresAt, now)}`;
  }

  const totalSeconds = Math.ceil(remaining / 1000);
  if (totalSeconds < 60) {
    return `${totalSeconds}s remaining`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (minutes < 60) {
    return `${minutes}m ${secs.toString().padStart(2, '0')}s remaining`;
  }
  const hours = Math.floor(minutes / 60);
  const remMins = minutes % 60;
  if (hours < 24) {
    return `${hours}h ${remMins}m remaining`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h remaining`;
}
