import type { AIMetrics } from '../services/data/types';

interface NebiusModelBadgeProps {
  metrics?: AIMetrics | null;
  isDemoMode?: boolean;
  className?: string;
}

/**
 * Displays real server-measured model telemetry in a compact pill:
 *   "model-id | 840 ms | 212 tok/s"
 * Strictly hidden in demo mode or when no live telemetry exists.
 */
export function NebiusModelBadge({ metrics, isDemoMode = false, className = '' }: NebiusModelBadgeProps) {
  if (isDemoMode || !metrics || !metrics.model || typeof metrics.latencyMs !== 'number') {
    return null;
  }

  const isNebius = metrics.provider === 'nebius';
  const segments: string[] = [metrics.model, `${Math.round(metrics.latencyMs)} ms`];
  if (typeof metrics.tokensPerSec === 'number' && Number.isFinite(metrics.tokensPerSec) && metrics.tokensPerSec > 0) {
    segments.push(`${Math.round(metrics.tokensPerSec)} tok/s`);
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium tabular-nums border whitespace-nowrap max-w-full overflow-hidden ${
        isNebius
          ? 'bg-[#254D3C] text-[#FAF8F2] border-[#254D3C]'
          : 'bg-[#EDE6DA] text-[#252525] border-[#C6A76B]/60'
      } ${className}`}
      title={
        metrics.fallbackFrom
          ? `Fallback from ${metrics.fallbackFrom}: ${metrics.fallbackReason || 'provider error'}`
          : `Served by ${metrics.provider} (${metrics.model})`
      }
    >
      <span className="truncate">{segments.join(' | ')}</span>
    </span>
  );
}
