import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface ServerLinkRecord {
  id: string;
  alias: string;
  shortUrl?: string | null;
  targetUrl: string;
  createdAt: number;
  expiresAt: number | null;
  ttlLabel: string;
  maxClicks: number | null;
  passwordHash: string | null;
  passwordSalt: string | null;
  demoPasswordHint?: string;
  clicks: number;
  mobileClicks: number;
  desktopClicks: number;
  lastClickedAt: number | null;
}

type ClientLinkRecord = ServerLinkRecord;

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'links.json');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,20}$/;
const RESERVED_ALIASES = new Set([
  'api',
  'src',
  'assets',
  'dist',
  'public',
  'node_modules',
  'health',
  's',
]);

const TTL_META: Record<string, { shortLabel: string; ms: number | null }> = {
  never: { shortLabel: 'Never', ms: null },
  '1m': { shortLabel: '1 Minute', ms: 60 * 1000 },
  '1h': { shortLabel: '1 Hour', ms: 60 * 60 * 1000 },
  '24h': { shortLabel: '24 Hours', ms: 24 * 60 * 60 * 1000 },
  '7d': { shortLabel: '7 Days', ms: 7 * 24 * 60 * 60 * 1000 },
};

const SHORT_ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

function generateSalt(bytes = 16): string {
  return crypto.randomBytes(bytes).toString('hex');
}

function hashPasswordServer(password: string, salt: string): string {
  return crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
}

function generateRandomAlias(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SHORT_ALPHABET[bytes[i] % SHORT_ALPHABET.length];
  }
  return out;
}

function normalizeUrlServer(raw: string): { url: string | null; error?: string } {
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
    if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
      return { url: null, error: 'Enter a valid domain (e.g. cloud.google.com).' };
    }
    return { url: parsed.toString() };
  } catch {
    return { url: null, error: 'Enter a valid web address.' };
  }
}

function buildSeededLinks(): ServerLinkRecord[] {
  const now = Date.now();
  const lockedSalt = generateSalt(12);
  const lockedHash = hashPasswordServer('snap2026', lockedSalt);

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

function loadStore(): ServerLinkRecord[] {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      const seeded = buildSeededLinks();
      saveStore(seeded);
      return seeded;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const seeded = buildSeededLinks();
      saveStore(seeded);
      return seeded;
    }
    return parsed.map((item) => ({
      ...item,
      maxClicks: item.maxClicks ?? null,
    }));
  } catch {
    return buildSeededLinks();
  }
}

function saveStore(records: ServerLinkRecord[]): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf8');
  } catch {
    // Ignore filesystem errors in read-only environments
  }
}

function sanitizeRecord(record: ServerLinkRecord): ClientLinkRecord {
  return {
    ...record,
    passwordHash: record.passwordHash ? 'protected' : null,
    passwordSalt: null,
  };
}

function findByCode(records: ServerLinkRecord[], code: string): ServerLinkRecord | undefined {
  const exact = records.find((r) => r.alias === code);
  if (exact) return exact;
  const lower = code.toLowerCase();
  return records.find((r) => r.alias.toLowerCase() === lower);
}

function detectDeviceFromReq(req: Request, explicitDevice?: unknown): 'mobile' | 'desktop' {
  if (explicitDevice === 'mobile' || explicitDevice === 'desktop') {
    return explicitDevice;
  }
  const ua = req.headers['user-agent'] || '';
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)
    ? 'mobile'
    : 'desktop';
}

function isExpired(record: ServerLinkRecord, now = Date.now()): boolean {
  return record.expiresAt !== null && now >= record.expiresAt;
}

function isLimitReached(record: ServerLinkRecord): boolean {
  return record.maxClicks !== null && record.maxClicks !== undefined && record.clicks >= record.maxClicks;
}

let linksStore: ServerLinkRecord[] = loadStore();

function resolveRequestOrigin(req: Request): string {
  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (/^https?:\/\/[^/\s]+$/i.test(originHeader)) {
    return originHeader;
  }
  const forwardedProto =
    typeof req.headers['x-forwarded-proto'] === 'string'
      ? req.headers['x-forwarded-proto'].split(',')[0].trim()
      : req.protocol;
  const host = req.get('host') || `localhost:${PORT}`;
  return `${forwardedProto || 'http'}://${host}`;
}

async function mintCompactShortUrl(_destinationSnapUrl: string): Promise<string | null> {
  return null;
}

let backfillPromise: Promise<void> | null = null;
function scheduleSeedShortUrlBackfill(origin: string): void {
  if (backfillPromise) return;
  const missing = linksStore.filter((item) => !item.shortUrl);
  if (missing.length === 0) return;

  backfillPromise = (async () => {
    let changed = false;
    for (const item of missing) {
      const minted = await mintCompactShortUrl(`${origin}/${encodeURIComponent(item.alias)}`);
      if (minted) {
        item.shortUrl = minted;
        changed = true;
      }
    }
    if (changed) {
      saveStore(linksStore);
    }
  })().finally(() => {
    backfillPromise = null;
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json());

  // API: List all links
  app.get('/api/links', (req: Request, res: Response) => {
    const origin = resolveRequestOrigin(req);
    scheduleSeedShortUrlBackfill(origin);
    res.json({ links: linksStore.map(sanitizeRecord) });
  });

  // API: Resolve a short code metadata safely
  app.get('/api/resolve/:code', (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim();
    const record = findByCode(linksStore, code);
    if (!record) {
      res.status(404).json({ status: 'not_found', record: null });
      return;
    }
    const now = Date.now();
    if (isExpired(record, now)) {
      res.json({ status: 'expired', record: sanitizeRecord(record) });
      return;
    }
    if (isLimitReached(record)) {
      res.json({ status: 'limit_reached', record: sanitizeRecord(record) });
      return;
    }
    if (record.passwordHash) {
      res.json({ status: 'locked', record: sanitizeRecord(record) });
      return;
    }
    res.json({ status: 'active', record: sanitizeRecord(record) });
  });

  // API: Create a new short link
  app.post('/api/links', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      targetUrl?: string;
      customAlias?: string;
      ttlOption?: string;
      maxClicks?: number | null;
      password?: string;
    };

    const normalized = normalizeUrlServer(String(body.targetUrl ?? ''));
    if (!normalized.url) {
      res.status(400).json({ error: normalized.error ?? 'Invalid destination URL.' });
      return;
    }

    const customAlias = String(body.customAlias ?? '').trim();
    const existingSet = new Set(linksStore.map((l) => l.alias.toLowerCase()));

    let alias = customAlias;
    if (alias) {
      if (alias.length < 3 || alias.length > 20 || !ALIAS_REGEX.test(alias)) {
        res.status(400).json({
          error: 'Alias must be 3–20 characters using letters, numbers, hyphens (-), or underscores (_).',
        });
        return;
      }
      if (RESERVED_ALIASES.has(alias.toLowerCase())) {
        res.status(400).json({ error: `"${alias}" is reserved. Choose another alias.` });
        return;
      }
      if (existingSet.has(alias.toLowerCase())) {
        res.status(409).json({ error: `"${alias}" is already taken. Choose another alias.` });
        return;
      }
    } else {
      do {
        alias = generateRandomAlias(6);
      } while (existingSet.has(alias.toLowerCase()) || RESERVED_ALIASES.has(alias.toLowerCase()));
    }

    const ttlKey = typeof body.ttlOption === 'string' && body.ttlOption in TTL_META ? body.ttlOption : 'never';
    const ttlMeta = TTL_META[ttlKey];
    const now = Date.now();
    const expiresAt = ttlMeta.ms !== null ? now + ttlMeta.ms : null;

    let maxClicks: number | null = null;
    if (body.maxClicks !== null && body.maxClicks !== undefined) {
      const parsedLimit = Number(body.maxClicks);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
        res.status(400).json({ error: 'Click limit must be a positive integer.' });
        return;
      }
      maxClicks = parsedLimit;
    }

    let passwordHash: string | null = null;
    let passwordSalt: string | null = null;
    const rawPassword = String(body.password ?? '').trim();
    if (rawPassword.length > 0) {
      passwordSalt = generateSalt(16);
      passwordHash = hashPasswordServer(rawPassword, passwordSalt);
    }

    const origin = resolveRequestOrigin(req);
    const snapUrl = `${origin}/${encodeURIComponent(alias)}`;
    const compactShortUrl = await mintCompactShortUrl(snapUrl);

    const record: ServerLinkRecord = {
      id: `lnk_${now}_${crypto.randomBytes(3).toString('hex')}`,
      alias,
      shortUrl: compactShortUrl,
      targetUrl: normalized.url,
      createdAt: now,
      expiresAt,
      ttlLabel: ttlMeta.shortLabel,
      maxClicks,
      passwordHash,
      passwordSalt,
      clicks: 0,
      mobileClicks: 0,
      desktopClicks: 0,
      lastClickedAt: null,
    };

    linksStore = [record, ...linksStore];
    saveStore(linksStore);

    res.status(201).json({ record: sanitizeRecord(record) });
  });

  // API: Record a visit (in-app test or simulated analytics visit)
  app.post('/api/links/:code/visit', (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim();
    const record = findByCode(linksStore, code);
    if (!record) {
      res.status(404).json({ error: 'Link not found.' });
      return;
    }
    if (isExpired(record)) {
      res.status(410).json({ error: 'Link has expired.' });
      return;
    }
    if (isLimitReached(record)) {
      res.status(429).json({ error: 'Click limit reached.' });
      return;
    }

    const device = detectDeviceFromReq(req, req.body?.device);
    record.clicks += 1;
    if (device === 'mobile') {
      record.mobileClicks += 1;
    } else {
      record.desktopClicks += 1;
    }
    record.lastClickedAt = Date.now();
    saveStore(linksStore);

    res.json({ record: sanitizeRecord(record) });
  });

  // API: Verify password and unlock link
  app.post('/api/links/:code/unlock', (req: Request, res: Response) => {
    const code = String(req.params.code || '').trim();
    const record = findByCode(linksStore, code);
    if (!record) {
      res.status(404).json({ error: 'Link not found.' });
      return;
    }
    if (isExpired(record)) {
      res.status(410).json({ error: 'Link has expired.' });
      return;
    }
    if (isLimitReached(record)) {
      res.status(429).json({ error: 'Click limit reached.' });
      return;
    }

    const password = String(req.body?.password ?? '');
    if (!password.trim()) {
      res.status(400).json({ error: 'Enter the link password to continue.' });
      return;
    }

    if (record.passwordHash && record.passwordSalt) {
      const candidateHash = hashPasswordServer(password, record.passwordSalt);
      if (candidateHash !== record.passwordHash) {
        res.status(401).json({ error: 'Incorrect password. Please try again.' });
        return;
      }
    }

    const device = detectDeviceFromReq(req, req.body?.device);
    record.clicks += 1;
    if (device === 'mobile') {
      record.mobileClicks += 1;
    } else {
      record.desktopClicks += 1;
    }
    record.lastClickedAt = Date.now();
    saveStore(linksStore);

    res.json({
      ok: true,
      targetUrl: record.targetUrl,
      record: sanitizeRecord(record),
    });
  });

  // API: Reset demo links
  app.post('/api/links/reset', (_req: Request, res: Response) => {
    linksStore = buildSeededLinks();
    saveStore(linksStore);
    res.json({ links: linksStore.map(sanitizeRecord) });
  });

  // API: Delete a link
  app.delete('/api/links/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '').trim();
    const prevLength = linksStore.length;
    linksStore = linksStore.filter((item) => item.id !== id);
    if (linksStore.length === prevLength) {
      res.status(404).json({ error: 'Link not found.' });
      return;
    }
    saveStore(linksStore);
    res.json({ ok: true });
  });

  // Real HTTP Redirect Handler for copied short URLs
  const handleShortRedirect = (code: string, req: Request, res: Response, next: NextFunction) => {
    const record = findByCode(linksStore, code);
    if (!record) {
      next();
      return;
    }

    const now = Date.now();
    if (isExpired(record, now) || isLimitReached(record) || Boolean(record.passwordHash)) {
      // Let SPA render 410 Expired, Limit Reached, or Protected Link Password Unlock screen
      next();
      return;
    }

    const device = detectDeviceFromReq(req);
    record.clicks += 1;
    if (device === 'mobile') {
      record.mobileClicks += 1;
    } else {
      record.desktopClicks += 1;
    }
    record.lastClickedAt = now;
    saveStore(linksStore);

    res.redirect(302, record.targetUrl);
  };

  app.get('/s/:code', (req: Request, res: Response, next: NextFunction) => {
    handleShortRedirect(String(req.params.code || '').trim(), req, res, next);
  });

  app.get('/', (req: Request, res: Response, next: NextFunction) => {
    const s = typeof req.query.s === 'string' ? req.query.s.trim() : '';
    if (s) {
      handleShortRedirect(s, req, res, next);
      return;
    }
    next();
  });

  app.get('/:code', (req: Request, res: Response, next: NextFunction) => {
    const code = String(req.params.code || '').trim();
    if (!ALIAS_REGEX.test(code) || RESERVED_ALIASES.has(code.toLowerCase())) {
      next();
      return;
    }
    handleShortRedirect(code, req, res, next);
  });

  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.npm_lifecycle_event === 'start' && fs.existsSync(path.join(DIST_DIR, 'index.html')));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SnapLink server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
