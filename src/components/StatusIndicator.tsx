import { CheckCircle2, Clock, Lock, ShieldAlert } from 'lucide-react';
import { LinkStatus } from '../types/link';

interface StatusIndicatorProps {
  status: LinkStatus;
  compact?: boolean;
}

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  if (status === LinkStatus.Expired) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#FF3B30]/[0.09] font-medium text-[#D70015] ${
          compact ? 'px-2 py-0.5 text-[11.5px]' : 'px-2.5 py-1 text-[12px]'
        }`}
      >
        <Clock className="h-3 w-3 shrink-0" strokeWidth={2.2} />
        <span>Expired</span>
      </span>
    );
  }

  if (status === LinkStatus.LimitReached) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#FF3B30]/[0.09] font-medium text-[#D70015] ${
          compact ? 'px-2 py-0.5 text-[11.5px]' : 'px-2.5 py-1 text-[12px]'
        }`}
      >
        <ShieldAlert className="h-3 w-3 shrink-0" strokeWidth={2.2} />
        <span>Limit Reached</span>
      </span>
    );
  }

  if (status === LinkStatus.Locked) {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#FF9500]/[0.11] font-medium text-[#B25E00] ${
          compact ? 'px-2 py-0.5 text-[11.5px]' : 'px-2.5 py-1 text-[12px]'
        }`}
      >
        <Lock className="h-3 w-3 shrink-0" strokeWidth={2.2} />
        <span>Locked</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md bg-[#34C759]/[0.12] font-medium text-[#1D7F38] ${
        compact ? 'px-2 py-0.5 text-[11.5px]' : 'px-2.5 py-1 text-[12px]'
      }`}
    >
      <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={2.2} />
      <span>Active</span>
    </span>
  );
}
