import { motion } from 'motion/react';
import { BarChart3, FolderKanban, Link2, ExternalLink, Home } from 'lucide-react';
import { AppSection } from '../types/link';
import { SquircleIcon } from './SquircleIcon';

interface TopToolbarProps {
  activeSection: AppSection;
  onChangeSection: (section: AppSection) => void;
  onOpenTestCode: () => void;
  onReturnToHero: () => void;
}

const SEGMENTS: { id: AppSection; label: string; icon: typeof Link2 }[] = [
  { id: AppSection.Shorten, label: 'Shorten', icon: Link2 },
  { id: AppSection.Analytics, label: 'Analytics', icon: BarChart3 },
  { id: AppSection.Manage, label: 'Manage', icon: FolderKanban },
];

export function TopToolbar({
  activeSection,
  onChangeSection,
  onOpenTestCode,
  onReturnToHero,
}: TopToolbarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b border-black/[0.08] bg-[#F5F5F7]/85 backdrop-blur-2xl">
      <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        {/* Zone 1: Glossy squircle icon + single-line brand (click returns to Hero) */}
        <button
          type="button"
          onClick={onReturnToHero}
          title="Return to Welcome Screen"
          className="flex shrink-0 items-center gap-2.5 rounded-lg py-1 pr-2 text-left transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3]"
        >
          <SquircleIcon size={30} />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
            SnapLink
          </span>
        </button>

        {/* Zone 2: macOS sliding Segmented Control */}
        <nav
          aria-label="Primary Workspace"
          className="relative flex items-center rounded-[11px] border border-black/[0.07] bg-black/[0.05] p-[3px]"
        >
          {SEGMENTS.map((segment) => {
            const isActive = activeSection === segment.id;
            const Icon = segment.icon;
            return (
              <button
                key={segment.id}
                type="button"
                onClick={() => onChangeSection(segment.id)}
                className={`relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3] sm:px-4 ${
                  isActive ? 'text-[#1D1D1F]' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="macos-segmented-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 -z-10 rounded-[8px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1),0_0.5px_1px_rgba(0,0,0,0.06)]"
                  />
                )}
                <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{segment.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick actions (Return to Hero + Test Link) */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onReturnToHero}
            title="Welcome Screen"
            aria-label="Return to Welcome Screen"
            className="hidden h-8 w-8 items-center justify-center rounded-[8px] border border-black/[0.08] bg-white/85 text-[#6E6E73] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-white hover:text-[#1D1D1F] sm:flex"
          >
            <Home className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={onOpenTestCode}
            className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-black/[0.08] bg-white/85 px-3 text-[12.5px] font-medium text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0071E3]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#0071E3]" strokeWidth={2} />
            <span className="hidden sm:inline">Test Link</span>
            <span className="sm:hidden">Test</span>
          </button>
        </div>
      </div>
    </header>
  );
}
