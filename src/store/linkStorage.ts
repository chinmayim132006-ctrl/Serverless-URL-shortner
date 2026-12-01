import { LinkRecord, TtlOption } from '../types/link';
import { hashPassword, hashPasswordSync, generateSalt } from '../utils/crypto';
import { detectDeviceType, generateRandomAlias, getTtlMeta } from '../utils/links';

const STORAGE_KEY = 'snaplink_records_v1';

function buildSeededLinks(): LinkRecord[] {
  const now = Date.now();
  const lockedSalt = generateSalt(12);
  const lockedHash = hashPasswordSync('snap2026', lockedSalt);

  return [
    {
      id: 'seed-active-1',
      alias: 'cloud-arch',
      targetUrl: 'https://cloud.google.com/architecture',
      createdAt: now - 3 * 24 * 60 * 60 * 1000,
      expiresAt: null,
      ttlLabel: 'Never',
      maxClicks: null,
      passwordHash: null,
      passwordSalt: null,
      clicks: 42,
      mobileClicks: 14,
      desktopClicks: 28,
      lastClickedAt: now - 18 * 60 * 1000,
    },
    {
      id: 'seed-locked-2',
      alias: 'team-roadmap',
      targetUrl: 'https://developer.apple.com/documentation',
      createdAt: now - 16 * 60 * 60 * 1000,
      expiresAt: now + 7 * 24 * 60 * 60 * 1000,
      ttlLabel: '7 Days',
      maxClicks: 25,
      passwordHash: lockedHash,
      passwordSalt: lockedSalt,
      demoPasswordHint: 'snap2026',
      clicks: 18,
      mobileClicks: 5,
      desktopClicks: 13,
      lastClickedAt: now - 52 * 60 * 1000,
    },
    {
      id: 'seed-expired-3',
      alias: 'sprint-demo',
      targetUrl: 'https://react.dev/reference/react',
      createdAt: now - 5 * 60 * 60 * 1000,
      expiresAt: now - 2 * 60 * 60 * 1000,
      ttlLabel: '1 Hour',
      maxClicks: null,
      passwordHash: null,
      passwordSalt: null,
      clicks: 27,
      mobileClicks: 11,
      desktopClicks: 16,
      lastClickedAt: now - 2 * 60 * 60 * 1000 - 4 * 60 * 1000,
    },
  ];
}

export function loadLinks(): LinkRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeededLinks();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = buildSeededLinks();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return (parsed as LinkRecord[]).map((item) => ({
      ...item,
      maxClicks: item.maxClicks ?? null,
    }));
  } catch {
    return buildSeededLinks();
  }
}

export function saveLinks(links: LinkRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

export function resetDemoLinks(): LinkRecord[] {
  const seeded = buildSeededLinks();
  saveLinks(seeded);
  return seeded;
}

export async function createLinkRecord(params: {
  targetUrl: string;
  customAlias: string;
  ttlOption: TtlOption;
  maxClicks: number | null;
  password: string;
  existingLinks: LinkRecord[];
}): Promise<LinkRecord> {
  const now = Date.now();
  const existingSet = new Set(params.existingLinks.map((l) => l.alias.toLowerCase()));

  let alias = params.customAlias.trim();
  if (!alias) {
    do {
      alias = generateRandomAlias(6);
    } while (existingSet.has(alias.toLowerCase()));
  }

  const ttlMeta = getTtlMeta(params.ttlOption);
  const expiresAt = ttlMeta.ms !== null ? now + ttlMeta.ms : null;

  let passwordHash: string | null = null;
  let passwordSalt: string | null = null;
  const trimmedPassword = params.password.trim();
  if (trimmedPassword.length > 0) {
    const hashed = await hashPassword(trimmedPassword);
    passwordHash = hashed.hash;
    passwordSalt = hashed.salt;
  }

  return {
    id: `lnk_${now}_${Math.random().toString(36).slice(2, 8)}`,
    alias,
    targetUrl: params.targetUrl,
    createdAt: now,
    expiresAt,
    ttlLabel: ttlMeta.shortLabel,
    maxClicks: params.maxClicks,
    passwordHash,
    passwordSalt,
    clicks: 0,
    mobileClicks: 0,
    desktopClicks: 0,
    lastClickedAt: null,
  };
}

export function findLinkByCode(links: LinkRecord[], code: string): LinkRecord | undefined {
  const exact = links.find((l) => l.alias === code);
  if (exact) return exact;
  const lower = code.toLowerCase();
  return links.find((l) => l.alias.toLowerCase() === lower);
}

export function applyVisitToLinks(
  links: LinkRecord[],
  alias: string,
  forcedDevice?: 'mobile' | 'desktop'
): LinkRecord[] {
  const device = forcedDevice ?? detectDeviceType();
  const now = Date.now();
  return links.map((link) => {
    if (link.alias.toLowerCase() !== alias.toLowerCase()) {
      return link;
    }
    if (link.maxClicks !== null && link.maxClicks !== undefined && link.clicks >= link.maxClicks) {
      return link;
    }
    return {
      ...link,
      clicks: link.clicks + 1,
      mobileClicks: link.mobileClicks + (device === 'mobile' ? 1 : 0),
      desktopClicks: link.desktopClicks + (device === 'desktop' ? 1 : 0),
      lastClickedAt: now,
    };
  });
}

export async function fetchServerLinks(): Promise<LinkRecord[] | null> {
  try {
    const res = await fetch('/api/links', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { links?: LinkRecord[] };
    return Array.isArray(data.links) ? data.links : null;
  } catch {
    return null;
  }
}

export async function createServerLink(params: {
  targetUrl: string;
  customAlias: string;
  ttlOption: TtlOption;
  maxClicks: number | null;
  password: string;
}): Promise<{ record?: LinkRecord; error?: string; networkError?: boolean }> {
  try {
    const res = await fetch('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as { record?: LinkRecord; error?: string };
    if (!res.ok) {
      return { error: data.error ?? 'Failed to create short link.' };
    }
    return { record: data.record };
  } catch {
    return { networkError: true };
  }
}

export async function recordServerVisit(
  alias: string,
  device: 'mobile' | 'desktop'
): Promise<LinkRecord | null> {
  try {
    const res = await fetch(`/api/links/${encodeURIComponent(alias)}/visit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { record?: LinkRecord };
    return data.record ?? null;
  } catch {
    return null;
  }
}

export async function unlockServerLink(
  alias: string,
  password: string,
  device: 'mobile' | 'desktop'
): Promise<{
  ok: boolean;
  targetUrl?: string;
  record?: LinkRecord;
  error?: string;
  networkError?: boolean;
}> {
  try {
    const res = await fetch(`/api/links/${encodeURIComponent(alias)}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, device }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      targetUrl?: string;
      record?: LinkRecord;
      error?: string;
    };
    if (!res.ok) {
      return { ok: false, error: data.error ?? 'Incorrect password.' };
    }
    return { ok: true, targetUrl: data.targetUrl, record: data.record };
  } catch {
    return { ok: false, networkError: true };
  }
}

export async function deleteServerLink(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/links/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function resetServerLinks(): Promise<LinkRecord[] | null> {
  try {
    const res = await fetch('/api/links/reset', { method: 'POST' });
    if (!res.ok) return null;
    const data = (await res.json()) as { links?: LinkRecord[] };
    return Array.isArray(data.links) ? data.links : null;
  } catch {
    return null;
  }
}

export { STORAGE_KEY };

