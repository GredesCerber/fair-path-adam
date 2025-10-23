import type { Card } from '@fairpath/shared/types/entities';
import { Button, Modal } from '@fairpath/ui';

export interface EventModalProps {
  activeCard: Card | null;
  onSubmitAnswer: (choiceId: string) => void;
}

export const EventModal = ({ activeCard, onSubmitAnswer }: EventModalProps) => {
  if (!activeCard) return null;

  return (
    <Modal open>
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">{activeCard.title}</h2>
          <p className="text-sm text-slate-300">{activeCard.body}</p>
        </div>
        <div className="flex flex-col gap-2">
          {activeCard.choices.map((choice) => (
            <Button key={choice.id} onClick={() => onSubmitAnswer(choice.id)} variant="secondary">
              <span className="block text-left">
                <span className="block font-semibold">{choice.label}</span>
                <span className="block text-xs text-slate-200">{choice.explanation}</span>
              </span>
            </Button>
          ))}
        </div>
      </div>
    </Modal>
  );
};
