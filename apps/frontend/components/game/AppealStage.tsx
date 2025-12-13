import React, { useState } from 'react';
import { Card, Button, Textarea, Badge, Avatar } from '../ui';

export interface Appeal {
  id: string;
  playerId: string;
  playerName: string;
  targetPlayerId: string;
  targetPlayerName: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  votes: {
    approve: number;
    reject: number;
  };
}

export interface AppealStageProps {
  appeals: Appeal[];
  currentUserId: string;
  canSubmitAppeal: boolean;
  onSubmitAppeal?: (targetPlayerId: string, reason: string) => void;
  onVoteAppeal?: (appealId: string, vote: 'approve' | 'reject') => void;
}

export function AppealStage({
  appeals,
  currentUserId,
  canSubmitAppeal,
  onSubmitAppeal,
  onVoteAppeal,
}: AppealStageProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [appealReason, setAppealReason] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState('');

  const handleSubmitAppeal = async () => {
    if (!selectedPlayerId || !appealReason.trim()) return;

    setIsSubmitting(true);
    try {
      await onSubmitAppeal?.(selectedPlayerId, appealReason);
      setAppealReason('');
      setSelectedPlayerId('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingAppeals = appeals.filter((a) => a.status === 'pending');
  const resolvedAppeals = appeals.filter((a) => a.status !== 'pending');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Этап апелляций
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Игроки могут оспорить несправедливые оценки
        </p>
      </div>

      {/* Submit Appeal Form */}
      {canSubmitAppeal && (
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Подать апелляцию
          </h3>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Выберите игрока
              </label>
              <select
                value={selectedPlayerId}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                         bg-white dark:bg-gray-800 text-gray-900 dark:text-white
                         focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">-- Выберите игрока --</option>
                {/* TODO: Add player options from game state */}
              </select>
            </div>

            <Textarea
              label="Причина апелляции"
              placeholder="Опишите, почему вы считаете оценку несправедливой..."
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              rows={4}
              maxLength={500}
              showCount
            />

            <Button
              onClick={handleSubmitAppeal}
              disabled={!selectedPlayerId || !appealReason.trim() || isSubmitting}
              loading={isSubmitting}
              className="w-full"
            >
              Подать апелляцию
            </Button>
          </div>
        </Card>
      )}

      {/* Pending Appeals */}
      {pendingAppeals.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Текущие апелляции ({pendingAppeals.length})
          </h3>
          <div className="space-y-3">
            {pendingAppeals.map((appeal) => (
              <Card key={appeal.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Avatar name={appeal.playerName} size="sm" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {appeal.playerName}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        оспаривает оценку от {appeal.targetPlayerName}
                      </p>
                    </div>
                  </div>
                  <Badge variant="primary">На рассмотрении</Badge>
                </div>

                <p className="text-gray-700 dark:text-gray-300 mb-4">
                  {appeal.reason}
                </p>

                {/* Voting */}
                {appeal.playerId !== currentUserId && (
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => onVoteAppeal?.(appeal.id, 'approve')}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-semibold"
                    >
                      Поддержать ({appeal.votes.approve})
                    </button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onVoteAppeal?.(appeal.id, 'reject')}
                    >
                      Отклонить ({appeal.votes.reject})
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Resolved Appeals */}
      {resolvedAppeals.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Завершённые апелляции ({resolvedAppeals.length})
          </h3>
          <div className="space-y-3">
            {resolvedAppeals.map((appeal) => (
              <Card key={appeal.id} className="p-6 opacity-75">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <Avatar name={appeal.playerName} size="sm" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {appeal.playerName}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        оспаривал(а) оценку от {appeal.targetPlayerName}
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant={appeal.status === 'approved' ? 'green' : 'red'}
                  >
                    {appeal.status === 'approved' ? 'Одобрена' : 'Отклонена'}
                  </Badge>
                </div>

                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  {appeal.reason}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* No Appeals */}
      {appeals.length === 0 && (
        <Card className="p-8 text-center">
          <p className="text-gray-500 dark:text-gray-400">
            Пока нет апелляций
          </p>
        </Card>
      )}
    </div>
  );
}
