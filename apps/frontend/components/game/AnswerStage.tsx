import React, { useState } from 'react';
import { Textarea, Button } from '../ui';
import { GameStage } from './GameStage';

export interface AnswerStageProps {
  question: string;
  timeRemaining: number;
  currentRound: number;
  totalRounds: number;
  onSubmit: (answer: string) => void;
  disabled?: boolean;
}

export const AnswerStage: React.FC<AnswerStageProps> = ({
  question,
  timeRemaining,
  currentRound,
  totalRounds,
  onSubmit,
  disabled = false,
}) => {
  const [answer, setAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (answer.trim() && !submitted) {
      onSubmit(answer.trim());
      setSubmitted(true);
    }
  };

  return (
    <GameStage
      stage="answer"
      timeRemaining={timeRemaining}
      currentRound={currentRound}
      totalRounds={totalRounds}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Question */}
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg border-2 border-blue-200 dark:border-blue-800">
          <h3 className="text-sm font-semibold text-blue-600 dark:text-blue-400 mb-2">
            Вопрос:
          </h3>
          <p className="text-lg font-medium text-gray-900 dark:text-white">
            {question}
          </p>
        </div>

        {/* Answer Input */}
        <div>
          <label
            htmlFor="answer"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
          >
            Ваш ответ:
          </label>
          <Textarea
            id="answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Введите ваш ответ здесь..."
            rows={6}
            disabled={disabled || submitted}
            maxLength={500}
            showCount
          />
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
              <span className="font-medium">Ответ отправлен!</span>
            </div>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!answer.trim() || disabled}
              size="lg"
            >
              Отправить ответ
            </Button>
          )}
        </div>
      </div>
    </GameStage>
  );
};
