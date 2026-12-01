export enum AppSection {
  Shorten = 'shorten',
  Analytics = 'analytics',
  Manage = 'manage',
}

export enum TtlOption {
  Never = 'never',
  OneMinute = '1m',
  OneHour = '1h',
  TwentyFourHours = '24h',
  SevenDays = '7d',
}

export enum LinkStatus {
  Active = 'active',
  Locked = 'locked',
  Expired = 'expired',
  LimitReached = 'limit_reached',
}

export enum FilterMode {
  All = 'all',
  Active = 'active',
  Locked = 'locked',
  Expired = 'expired',
}

export type DeviceType = 'mobile' | 'desktop';

export interface LinkRecord {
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

export interface ToastMessage {
  id: string;
  text: string;
}
