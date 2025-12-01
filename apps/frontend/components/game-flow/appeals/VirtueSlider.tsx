import type { ChangeEvent } from 'react';
import type { TranslateFn } from '../types';
import { VIRTUE_COLORS } from './constants';

export type VirtueType = 'honesty' | 'justice' | 'responsibility';

export interface VirtueSliderProps {
  virtue: VirtueType;
  value: number;
  max: number;
  onChange: (value: string) => void;
  disabled?: boolean;
  t: TranslateFn;
  showTooltip?: boolean;
}

/**
 * Clamp slider value to [0, max], defaulting to max/2 if invalid.
 */
export const clampSliderValue = (value: string | number | null | undefined, max: number): number => {
  const cap = Number.isFinite(max) && max > 0 ? max : 1;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.min(cap, value));
  }
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.min(cap, parsed));
    }
  }
  return Math.round((cap / 2) * 10) / 10;
};

/**
 * Unified virtue slider component with consistent theming.
 * Used in both HostConsole and mobile AppealPanel.
 */
export function VirtueSlider({
  virtue,
  value,
  max,
  onChange,
  disabled = false,
  t,
  showTooltip = false,
}: VirtueSliderProps) {
  const colors = VIRTUE_COLORS[virtue];
  const labelKey = `gameFlow.appealPanel.resolveInputs.final${virtue.charAt(0).toUpperCase()}${virtue.slice(1)}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className={`flex items-center gap-1.5 ${colors.text}`}>
          <span>{colors.icon}</span>
          <span>{t(labelKey)}</span>
          {showTooltip && (
            <span 
              className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-700/50 text-slate-400 text-[10px] cursor-help" 
              title={t('gameFlow.appealDesktop.sliderTooltip')}
            >
              ?
            </span>
          )}
        </span>
        <span className="font-semibold text-slate-100">
          {value.toFixed(1)} / {max.toFixed(1)}
        </span>
      </div>
      <div className="relative">
        <input
          type="range"
          min={0}
          max={max}
          step={0.1}
          value={value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          disabled={disabled}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-700 ${colors.accent}`}
        />
        {/* Progress indicator */}
        <div
          className={`absolute top-0 left-0 h-2 rounded-l-lg pointer-events-none ${colors.bg.replace('/10', '/40')}`}
          style={{ width: `${(value / max) * 100}%` }}
        />
      </div>
    </div>
  );
}
