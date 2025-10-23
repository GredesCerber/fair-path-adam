import type { Lifecycle } from '@fairpath/shared/types/game';
import type { Vote } from '@fairpath/shared/types/entities';
import { Button, Card } from '@fairpath/ui';

export interface VotingPanelProps {
  lifecycle: Lifecycle;
  votes: Vote[];
  onVote: (choiceId: string) => void;
}

export const VotingPanel = ({ lifecycle, votes, onVote }: VotingPanelProps) => {
  const isVoting = lifecycle.state === 'VOTING';

  return (
    <Card className="space-y-3">
      <header>
        <p className="text-sm text-slate-300">Состояние: {lifecycle.state}</p>
      </header>
      <div className="space-y-2 text-sm text-slate-200">
        {votes.length === 0 && <p>Пока нет голосов.</p>}
        {votes.map((vote) => (
          <div className="flex items-center justify-between" key={vote.id}>
            <span>{vote.voterId}</span>
            <span className="text-xs text-slate-400">→ {vote.choiceId}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button disabled={!isVoting} onClick={() => onVote('choice-approval')} variant="secondary">
          Голосовать «за»
        </Button>
        <Button disabled={!isVoting} onClick={() => onVote('choice-reject')} variant="ghost">
          Голосовать «против»
        </Button>
      </div>
    </Card>
  );
};
