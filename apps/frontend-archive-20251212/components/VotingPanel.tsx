import type { Lifecycle } from '@fairpath/shared/types/game';
import type { Vote } from '@fairpath/shared/types/entities';
import { useTranslation } from 'next-i18next';
import { Button, Card } from '@fairpath/ui';

export interface VotingPanelProps {
  lifecycle: Lifecycle;
  votes: Vote[];
  onVote: (choiceId: string) => void;
}

export const VotingPanel = ({ lifecycle, votes, onVote }: VotingPanelProps) => {
  const { t } = useTranslation('common');
  const state = lifecycle.state;
  const isVoting = state === 'REVIEW' || (state as string) === 'VOTING';
  const stateLabel = t(`votingPanel.states.${lifecycle.state}`, {
    defaultValue: lifecycle.state,
  });
  const approveLabel = t('votingPanel.actions.approve');
  const rejectLabel = t('votingPanel.actions.reject');

  return (
    <Card className="space-y-3">
      <header>
        <p className="text-sm text-slate-300">
          {t('votingPanel.stateLabel', { state: stateLabel })}
        </p>
      </header>
      <div className="space-y-2 text-sm text-slate-200">
        {votes.length === 0 && <p>{t('votingPanel.noVotes')}</p>}
        {votes.map((vote) => (
          <div className="flex items-center justify-between" key={vote.id}>
            <span>{vote.voterId}</span>
            <span className="text-xs text-slate-400">
              {t('votingPanel.choiceArrow', { choice: vote.choiceId })}
            </span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button
          disabled={!isVoting}
          onClick={() => onVote('choice-approval')}
          variant="secondary"
        >
          {approveLabel}
        </Button>
        <Button
          disabled={!isVoting}
          onClick={() => onVote('choice-reject')}
          variant="ghost"
        >
          {rejectLabel}
        </Button>
      </div>
    </Card>
  );
};
