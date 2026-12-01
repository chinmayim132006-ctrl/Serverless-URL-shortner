import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Clock,
  Globe,
  Link2,
  Lock,
  QrCode,
  Smartphone,
} from 'lucide-react';
import { SquircleIcon } from './SquircleIcon';

interface AmbientHeroProps {
  onEnter: () => void;
  totalLinks?: number;
}

interface AmbientItem {
  id: string;
  kind: 'url' | 'code' | 'badge';
  phrases: string[];
  sublabel?: string;
  icon: typeof Link2;
  top: string;
  direction: 'ltr' | 'rtl';
  durationSec: number;
  offsetSec: number;
  typeSpeedMs: number;
  startDelayMs: number;
  blurClass: string;
  opacityClass: string;
  mobileVisible?: boolean;
}

const AMBIENT_ITEMS: AmbientItem[] = [
  // Lane 1 (7% · LTR) — 2 staggered cards
  {
    id: 'amb-1a',
    kind: 'url',
    phrases: ['https://cloud.google.com/run', 'https://cloud.google.com/architecture'],
    icon: Globe,
    top: '7%',
    direction: 'ltr',
    durationSec: 24,
    offsetSec: 3,
    typeSpeedMs: 48,
    startDelayMs: 40,
    blurClass: '',
    opacityClass: 'opacity-75',
    mobileVisible: true,
  },
  {
    id: 'amb-1b',
    kind: 'code',
    phrases: ['/edge-router', '/cloud-run', '/serverless'],
    sublabel: 'Active',
    icon: Link2,
    top: '7%',
    direction: 'ltr',
    durationSec: 24,
    offsetSec: 15,
    typeSpeedMs: 56,
    startDelayMs: 280,
    blurClass: '',
    opacityClass: 'opacity-70',
    mobileVisible: true,
  },

  // Lane 2 (15% · RTL) — 2 staggered cards
  {
    id: 'amb-2a',
    kind: 'code',
    phrases: ['/cloud-arch', '/run-deploy', '/edge-fn'],
    sublabel: '42 clicks',
    icon: Link2,
    top: '15%',
    direction: 'rtl',
    durationSec: 22,
    offsetSec: 4,
    typeSpeedMs: 58,
    startDelayMs: 180,
    blurClass: '',
    opacityClass: 'opacity-75',
    mobileVisible: true,
  },
  {
    id: 'amb-2b',
    kind: 'url',
    phrases: ['https://vercel.com/edge', 'https://aws.amazon.com/lambda'],
    icon: Globe,
    top: '15%',
    direction: 'rtl',
    durationSec: 22,
    offsetSec: 15,
    typeSpeedMs: 50,
    startDelayMs: 420,
    blurClass: '',
    opacityClass: 'opacity-70',
  },

  // Lane 3 (23% · LTR) — 2 staggered cards
  {
    id: 'amb-3a',
    kind: 'badge',
    phrases: ['TTL · 1 Minute', 'TTL · 24 Hours'],
    icon: Clock,
    top: '23%',
    direction: 'ltr',
    durationSec: 26,
    offsetSec: 6,
    typeSpeedMs: 54,
    startDelayMs: 120,
    blurClass: 'blur-[0.2px]',
    opacityClass: 'opacity-65',
  },
  {
    id: 'amb-3b',
    kind: 'url',
    phrases: ['https://firebase.google.com/docs', 'https://kubernetes.io/docs'],
    icon: Globe,
    top: '23%',
    direction: 'ltr',
    durationSec: 26,
    offsetSec: 19,
    typeSpeedMs: 46,
    startDelayMs: 360,
    blurClass: '',
    opacityClass: 'opacity-70',
    mobileVisible: true,
  },

  // Lane 4 (31% · RTL) — 2 staggered cards
  {
    id: 'amb-4a',
    kind: 'badge',
    phrases: ['SHA-256 Lock', 'Passcode Gate'],
    icon: Lock,
    top: '31%',
    direction: 'rtl',
    durationSec: 24,
    offsetSec: 2,
    typeSpeedMs: 52,
    startDelayMs: 90,
    blurClass: '',
    opacityClass: 'opacity-70',
  },
  {
    id: 'amb-4b',
    kind: 'code',
    phrases: ['/api-gateway', '/auth-flow', '/v2-docs'],
    sublabel: '29 clicks',
    icon: ArrowUpRight,
    top: '31%',
    direction: 'rtl',
    durationSec: 24,
    offsetSec: 14,
    typeSpeedMs: 60,
    startDelayMs: 320,
    blurClass: '',
    opacityClass: 'opacity-70',
  },

  // Lane 5 (39% · LTR) — 2 staggered cards
  {
    id: 'amb-5a',
    kind: 'url',
    phrases: ['https://developer.apple.com/design', 'https://webkit.org/blog'],
    icon: Globe,
    top: '39%',
    direction: 'ltr',
    durationSec: 28,
    offsetSec: 8,
    typeSpeedMs: 44,
    startDelayMs: 220,
    blurClass: 'blur-[0.3px]',
    opacityClass: 'opacity-60',
  },
  {
    id: 'amb-5b',
    kind: 'badge',
    phrases: ['Custom Alias', 'Short Link Ready'],
    icon: Link2,
    top: '39%',
    direction: 'ltr',
    durationSec: 28,
    offsetSec: 22,
    typeSpeedMs: 56,
    startDelayMs: 460,
    blurClass: 'blur-[0.2px]',
    opacityClass: 'opacity-65',
  },

  // Lane 6 (57% · RTL) — 2 staggered cards
  {
    id: 'amb-6a',
    kind: 'url',
    phrases: ['https://github.com/serverless', 'https://nodejs.org/api'],
    icon: Globe,
    top: '57%',
    direction: 'rtl',
    durationSec: 26,
    offsetSec: 5,
    typeSpeedMs: 50,
    startDelayMs: 140,
    blurClass: 'blur-[0.3px]',
    opacityClass: 'opacity-60',
  },
  {
    id: 'amb-6b',
    kind: 'code',
    phrases: ['/launch-2026', '/docs-v2', '/design-kit'],
    sublabel: 'Active',
    icon: ArrowUpRight,
    top: '57%',
    direction: 'rtl',
    durationSec: 26,
    offsetSec: 18,
    typeSpeedMs: 58,
    startDelayMs: 380,
    blurClass: 'blur-[0.2px]',
    opacityClass: 'opacity-65',
  },

  // Lane 7 (65% · LTR) — 2 staggered cards
  {
    id: 'amb-7a',
    kind: 'badge',
    phrases: ['QR · PNG Export', 'QR · Instant Scan'],
    icon: QrCode,
    top: '65%',
    direction: 'ltr',
    durationSec: 22,
    offsetSec: 4,
    typeSpeedMs: 56,
    startDelayMs: 260,
    blurClass: '',
    opacityClass: 'opacity-70',
  },
  {
    id: 'amb-7b',
    kind: 'url',
    phrases: ['https://tailwindcss.com/docs', 'https://typescriptlang.org'],
    icon: Globe,
    top: '65%',
    direction: 'ltr',
    durationSec: 22,
    offsetSec: 15,
    typeSpeedMs: 48,
    startDelayMs: 80,
    blurClass: '',
    opacityClass: 'opacity-70',
    mobileVisible: true,
  },

  // Lane 8 (73% · RTL) — 2 staggered cards
  {
    id: 'amb-8a',
    kind: 'url',
    phrases: ['https://react.dev/reference', 'https://vitejs.dev/guide'],
    icon: Globe,
    top: '73%',
    direction: 'rtl',
    durationSec: 25,
    offsetSec: 7,
    typeSpeedMs: 46,
    startDelayMs: 110,
    blurClass: '',
    opacityClass: 'opacity-75',
    mobileVisible: true,
  },
  {
    id: 'amb-8b',
    kind: 'badge',
    phrases: ['HTTP 302 · Edge', 'HTTP 410 · TTL'],
    icon: Clock,
    top: '73%',
    direction: 'rtl',
    durationSec: 25,
    offsetSec: 19,
    typeSpeedMs: 54,
    startDelayMs: 340,
    blurClass: '',
    opacityClass: 'opacity-65',
  },

  // Lane 9 (81% · LTR) — 2 staggered cards
  {
    id: 'amb-9a',
    kind: 'code',
    phrases: ['/team-roadmap', '/sprint-demo', '/q4-notes'],
    sublabel: 'Protected',
    icon: Lock,
    top: '81%',
    direction: 'ltr',
    durationSec: 21,
    offsetSec: 3,
    typeSpeedMs: 60,
    startDelayMs: 200,
    blurClass: '',
    opacityClass: 'opacity-75',
    mobileVisible: true,
  },
  {
    id: 'amb-9b',
    kind: 'url',
    phrases: ['https://docker.com/get-started', 'https://nginx.org/en/docs'],
    icon: Globe,
    top: '81%',
    direction: 'ltr',
    durationSec: 21,
    offsetSec: 13,
    typeSpeedMs: 50,
    startDelayMs: 440,
    blurClass: '',
    opacityClass: 'opacity-70',
  },

  // Lane 10 (89% · RTL) — 2 staggered cards
  {
    id: 'amb-10a',
    kind: 'badge',
    phrases: ['Mobile · Desktop', 'iOS · macOS'],
    icon: Smartphone,
    top: '89%',
    direction: 'rtl',
    durationSec: 23,
    offsetSec: 2,
    typeSpeedMs: 54,
    startDelayMs: 160,
    blurClass: '',
    opacityClass: 'opacity-70',
  },
  {
    id: 'amb-10b',
    kind: 'code',
    phrases: ['/cloud-lab', '/snap-demo', '/short-url'],
    sublabel: '18 clicks',
    icon: Link2,
    top: '89%',
    direction: 'rtl',
    durationSec: 23,
    offsetSec: 13,
    typeSpeedMs: 58,
    startDelayMs: 390,
    blurClass: '',
    opacityClass: 'opacity-75',
    mobileVisible: true,
  },
];

function TypewriterText({
  phrases,
  speedMs,
  startDelayMs,
}: {
  phrases: string[];
  speedMs: number;
  startDelayMs: number;
}) {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [phase, setPhase] = useState<'waiting' | 'typing' | 'holding' | 'deleting'>('waiting');

  const currentPhrase = phrases[phraseIdx % phrases.length];

  useEffect(() => {
    let timer: number;

    if (phase === 'waiting') {
      timer = window.setTimeout(() => {
        setPhase('typing');
      }, startDelayMs);
    } else if (phase === 'typing') {
      if (charCount < currentPhrase.length) {
        timer = window.setTimeout(() => {
          setCharCount((c) => c + 1);
        }, speedMs);
      } else {
        timer = window.setTimeout(() => {
          setPhase('holding');
        }, 1800);
      }
    } else if (phase === 'holding') {
      timer = window.setTimeout(() => {
        setPhase('deleting');
      }, 300);
    } else {
      if (charCount > 0) {
        timer = window.setTimeout(() => {
          setCharCount((c) => c - 1);
        }, Math.max(20, Math.round(speedMs * 0.42)));
      } else {
        setPhraseIdx((idx) => (idx + 1) % phrases.length);
        setPhase('typing');
      }
    }

    return () => window.clearTimeout(timer);
  }, [phase, charCount, currentPhrase, phrases, speedMs, startDelayMs]);

  const visibleText = currentPhrase.slice(0, charCount);

  return (
    <span className="inline-flex items-center">
      <span>{visibleText || '\u00A0'}</span>
      <span
        aria-hidden="true"
        className="ml-[2px] inline-block h-[13px] w-[2px] rounded-full bg-[#0071E3] animate-pulse"
      />
    </span>
  );
}

export function AmbientHero({ onEnter }: AmbientHeroProps) {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#F5F5F7] px-6 select-none">
      {/* Subtle Apple-light ambient radial atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(0, 113, 227, 0.06), transparent 44%), radial-gradient(circle at 82% 78%, rgba(52, 199, 89, 0.05), transparent 42%), radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.72), transparent 60%)',
        }}
      />

      {/* Floating left-to-right & right-to-left typing link cards */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {AMBIENT_ITEMS.map((item) => {
          const Icon = item.icon;
          const animName = item.direction === 'ltr' ? 'ambient-ltr' : 'ambient-rtl';
          return (
            <div
              key={item.id}
              style={{
                top: item.top,
                left: 0,
                animation: `${animName} ${item.durationSec}s linear -${item.offsetSec}s infinite`,
                willChange: 'transform',
              }}
              className={`absolute ${
                item.mobileVisible ? 'flex' : 'hidden sm:flex'
              } items-center gap-2 rounded-xl border border-black/[0.08] bg-white/85 px-3 py-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.05)] backdrop-blur-md ${item.blurClass} ${item.opacityClass}`}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F5F5F7] text-[#0071E3]">
                <Icon className="h-3 w-3" strokeWidth={2.1} />
              </span>
              <span
                className={`whitespace-nowrap text-[11.5px] font-medium text-[#1D1D1F] ${
                  item.kind === 'badge' ? 'font-sans' : 'font-mono'
                }`}
              >
                <TypewriterText
                  phrases={item.phrases}
                  speedMs={item.typeSpeedMs}
                  startDelayMs={item.startDelayMs}
                />
              </span>
              {item.sublabel && (
                <span className="whitespace-nowrap border-l border-black/[0.08] pl-2 text-[11px] text-[#6E6E73]">
                  {item.sublabel}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Soft center radial halo so hero logo & title always remain crisp */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[480px] rounded-full bg-[#F5F5F7]/90 blur-3xl"
      />

      {/* Centered Hero Lockup */}
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        {/* Interactive Clickable SnapLink Squircle Icon ABOVE title */}
        <motion.button
          type="button"
          onClick={onEnter}
          aria-label="Open SnapLink workspace"
          whileHover={{ scale: 1.06, y: -3 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          className="group relative flex items-center justify-center rounded-[28px] p-2 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0071E3]"
        >
          {/* Ambient blue specular halo on hover */}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-[28px] bg-[#0071E3]/15 opacity-0 blur-xl transition-opacity duration-300 group-hover:opacity-100"
          />
          <div className="relative rounded-[24px] border border-white/80 bg-white/50 p-1.5 shadow-[0_18px_40px_rgba(0,113,227,0.18),0_2px_8px_rgba(0,0,0,0.06)] backdrop-blur-xl">
            <SquircleIcon size={84} />
          </div>
        </motion.button>

        {/* Brand Name Directly Below Logo */}
        <h1 className="mt-5 text-[42px] font-bold tracking-[-0.035em] text-[#1D1D1F] sm:text-[52px]">
          SnapLink
        </h1>

        <p className="mt-1.5 text-[15px] font-medium text-[#6E6E73]">
          Serverless URL Shortener
        </p>
      </motion.div>
    </div>
  );
}
