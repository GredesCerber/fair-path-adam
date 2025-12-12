import { useState } from 'react';
import { Button } from '@fairpath/ui';

export interface DiceProps {
  disabled?: boolean;
  lastRoll?: number | null;
  onRoll: () => Promise<void> | void;
}

export const Dice = ({ disabled, lastRoll = null, onRoll }: DiceProps) => {
  const [isRolling, setIsRolling] = useState(false);

  const handleRoll = async () => {
    if (isRolling) return;
    setIsRolling(true);
    try {
      await onRoll();
    } finally {
      setTimeout(() => setIsRolling(false), 600);
    }
  };

  return (
    <Button
      disabled={disabled || isRolling}
      onClick={handleRoll}
      variant="primary"
    >
      {isRolling ? '…' : lastRoll ? `🎲 ${lastRoll}` : '🎲'}
    </Button>
  );
};
