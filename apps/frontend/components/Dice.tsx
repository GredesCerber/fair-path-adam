import { useState } from 'react';
import { Button } from '@fairpath/ui';

export interface DiceProps {
  disabled?: boolean;
  onRoll: () => void;
}

export const Dice = ({ disabled, onRoll }: DiceProps) => {
  const [isRolling, setIsRolling] = useState(false);

  const handleRoll = () => {
    setIsRolling(true);
    onRoll();
    setTimeout(() => setIsRolling(false), 600);
  };

  return (
    <Button disabled={disabled || isRolling} onClick={handleRoll} variant="primary">
      {isRolling ? '…' : '🎲'}
    </Button>
  );
};
