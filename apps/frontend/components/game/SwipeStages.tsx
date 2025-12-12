import {
  useState,
  useRef,
  useCallback,
  useEffect,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import clsx from 'clsx';

export interface Stage {
  id: string;
  label: string;
  content: ReactNode;
  disabled?: boolean;
}

export interface SwipeStagesProps {
  stages: Stage[];
  activeStageId: string;
  onStageChange?: (stageId: string) => void;
  allowSwipe?: boolean;
  showIndicators?: boolean;
  showTabs?: boolean;
  className?: string;
}

const SWIPE_THRESHOLD = 50;
const SWIPE_VELOCITY_THRESHOLD = 0.3;

export function SwipeStages({
  stages,
  activeStageId,
  onStageChange,
  allowSwipe = true,
  showIndicators = true,
  showTabs = false,
  className,
}: SwipeStagesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number; time: number } | null>(null);
  const [touchDelta, setTouchDelta] = useState(0);
  const [isHorizontalSwipe, setIsHorizontalSwipe] = useState<boolean | null>(null);

  const activeIndex = stages.findIndex((s) => s.id === activeStageId);
  const enabledStages = stages.filter((s) => !s.disabled);

  const goToStage = useCallback(
    (stageId: string) => {
      const stage = stages.find((s) => s.id === stageId);
      if (stage && !stage.disabled && onStageChange) {
        onStageChange(stageId);
      }
    },
    [stages, onStageChange]
  );

  const goNext = useCallback(() => {
    const currentEnabledIndex = enabledStages.findIndex((s) => s.id === activeStageId);
    if (currentEnabledIndex < enabledStages.length - 1) {
      goToStage(enabledStages[currentEnabledIndex + 1].id);
    }
  }, [enabledStages, activeStageId, goToStage]);

  const goPrev = useCallback(() => {
    const currentEnabledIndex = enabledStages.findIndex((s) => s.id === activeStageId);
    if (currentEnabledIndex > 0) {
      goToStage(enabledStages[currentEnabledIndex - 1].id);
    }
  }, [enabledStages, activeStageId, goToStage]);

  // Touch handlers
  const handleTouchStart = (e: ReactTouchEvent) => {
    if (!allowSwipe) return;
    const touch = e.touches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY, time: Date.now() });
    setTouchDelta(0);
    setIsHorizontalSwipe(null);
  };

  const handleTouchMove = (e: ReactTouchEvent) => {
    if (!allowSwipe || !touchStart) return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;

    // Determine swipe direction on first significant movement
    if (isHorizontalSwipe === null) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        setIsHorizontalSwipe(Math.abs(deltaX) > Math.abs(deltaY));
      }
    }

    if (isHorizontalSwipe) {
      // Prevent vertical scroll during horizontal swipe
      e.preventDefault();
      setTouchDelta(deltaX);
    }
  };

  const handleTouchEnd = () => {
    if (!allowSwipe || !touchStart || !isHorizontalSwipe) {
      setTouchStart(null);
      setTouchDelta(0);
      setIsHorizontalSwipe(null);
      return;
    }

    const elapsed = Date.now() - touchStart.time;
    const velocity = Math.abs(touchDelta) / elapsed;

    if (Math.abs(touchDelta) > SWIPE_THRESHOLD || velocity > SWIPE_VELOCITY_THRESHOLD) {
      if (touchDelta > 0) {
        goPrev();
      } else {
        goNext();
      }
    }

    setTouchStart(null);
    setTouchDelta(0);
    setIsHorizontalSwipe(null);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'ArrowRight') {
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goNext, goPrev]);

  return (
    <div className={clsx('flex flex-col h-full', className)}>
      {/* Tabs (optional) */}
      {showTabs && (
        <div className="flex border-b border-white/10 bg-surface-elevated/50 backdrop-blur-sm">
          {stages.map((stage) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => goToStage(stage.id)}
              disabled={stage.disabled}
              className={clsx(
                'flex-1 py-3 px-4 text-sm font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
                stage.id === activeStageId
                  ? 'text-primary-400 border-b-2 border-primary-500 -mb-px'
                  : 'text-ink-muted hover:text-ink-base',
                stage.disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              {stage.label}
            </button>
          ))}
        </div>
      )}

      {/* Swipeable content */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{
            transform: `translateX(calc(-${activeIndex * 100}% + ${touchDelta}px))`,
            transition: touchDelta !== 0 ? 'none' : undefined,
          }}
        >
          {stages.map((stage) => (
            <div
              key={stage.id}
              className="w-full h-full flex-shrink-0 overflow-y-auto"
              aria-hidden={stage.id !== activeStageId}
            >
              {stage.content}
            </div>
          ))}
        </div>
      </div>

      {/* Dot indicators */}
      {showIndicators && stages.length > 1 && (
        <div className="flex justify-center gap-2 py-3 bg-surface-base/80 backdrop-blur-sm safe-area-bottom">
          {stages.map((stage, index) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => goToStage(stage.id)}
              disabled={stage.disabled}
              className={clsx(
                'h-2 rounded-full transition-all duration-300',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-base',
                index === activeIndex
                  ? 'w-6 bg-primary-500'
                  : 'w-2 bg-white/20 hover:bg-white/40',
                stage.disabled && 'opacity-30 cursor-not-allowed'
              )}
              aria-label={`Перейти к ${stage.label}`}
              aria-current={index === activeIndex ? 'step' : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default SwipeStages;
