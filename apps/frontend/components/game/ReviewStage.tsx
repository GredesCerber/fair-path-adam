import React, { useState } from 'react';
import { Button, Slider, Badge } from '../ui';
import { GameStage } from './GameStage';

export interface PlayerAnswer {
  playerId: string;
  playerName: string;
  answer: string;
}

export interface ReviewStageProps {
  answers: PlayerAnswer[];
  timeRemaining: number;
  currentRound: number;
  totalRounds: number;
  onSubmitRatings: (ratings: Record<string, Record<string, number>>) => void;
  disabled?: boolean;
}

const virtues = [
  { id: 'honesty', name: 'Честность', color: 'blue' },
  { id: 'wisdom', name: 'Мудрость', color: 'purple' },
  { id: 'courage', name: 'Смелость', color: 'red' },
  { id: 'justice', name: 'Справедливость', color: 'green' },
];

export const ReviewStage: React.FC<ReviewStageProps> = ({
  answers,
  timeRemaining,
  currentRound,
  totalRounds,
  onSubmitRatings,
  disabled = false,
}) => {
  const [ratings, setRatings] = useState<Record<string, Record<string, number>>>(
    {}
  );
  const [submitted, setSubmitted] = useState(false);

  const handleRatingChange = (
    playerId: string,
    virtueId: string,
    value: number
  ) => {
    setRatings((prev) => ({
      ...prev,
      [playerId]: {
        ...prev[playerId],
        [virtueId]: value,
      },
    }));
  };

  const handleSubmit = () => {
    if (!submitted) {
      onSubmitRatings(ratings);
      setSubmitted(true);
    }
  };

  const isComplete = answers.every((answer) =>
    virtues.every((virtue) => ratings[answer.playerId]?.[virtue.id] !== undefined)
  );

  return (
    <GameStage
      stage="review"
      timeRemaining={timeRemaining}
      currentRound={currentRound}
      totalRounds={totalRounds}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center mb-6">
          <p className="text-gray-600 dark:text-gray-400">
            Оцените ответы других игроков по 4 добродетелям (0-10 баллов)
          </p>
        </div>

        {/* Answers List */}
        <div className="space-y-6">
          {answers.map((answer) => (
            <div
              key={answer.playerId}
              className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6"
            >
              {/* Player Name */}
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold">
                  {answer.playerName[0].toUpperCase()}
                </div>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {answer.playerName}
                </span>
              </div>

              {/* Answer */}
              <div className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-lg mb-4">
                <p className="text-gray-700 dark:text-gray-300">{answer.answer}</p>
              </div>

              {/* Virtue Ratings */}
              <div className="space-y-4">
                {virtues.map((virtue) => (
                  <div key={virtue.id}>
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant={virtue.color as any}>{virtue.name}</Badge>
                      <span className="text-lg font-semibold text-gray-900 dark:text-white">
                        {ratings[answer.playerId]?.[virtue.id] ?? 5}
                      </span>
                    </div>
                    <Slider
                      value={ratings[answer.playerId]?.[virtue.id] ?? 5}
                      onChange={(value) =>
                        handleRatingChange(answer.playerId, virtue.id, value)
                      }
                      min={0}
                      max={10}
                      step={1}
                      disabled={disabled || submitted}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          {submitted ? (
            <div className="text-green-600 dark:text-green-400 flex items-center gap-2">
              <svg
                className="w-5 h-5"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="font-medium">Оценки отправлены!</span>
            </div>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!isComplete || disabled}
              size="lg"
            >
              Отправить оценки
            </Button>
          )}
        </div>
      </div>
    </GameStage>
  );
};
