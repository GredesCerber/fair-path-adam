import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Slider, Badge, Progress } from '../../ui';

export interface PlayerAnswer {
  playerId: string;
  playerName: string;
  answer: string;
  avatarUrl?: string;
}

export interface VirtueRating {
  honesty: number;
  wisdom: number;
  courage: number;
  justice: number;
}

export interface ReviewStageProps {
  /** Answers to review */
  answers: PlayerAnswer[];
  /** Time remaining in seconds */
  timeRemaining: number;
  /** Total time for this phase */
  totalTime?: number;
  /** Current round number */
  currentRound: number;
  /** Total number of rounds */
  totalRounds: number;
  /** Callback when ratings are submitted */
  onSubmitRatings: (ratings: Record<string, VirtueRating>) => void;
  /** Whether input is disabled */
  disabled?: boolean;
  /** Current user ID (to hide their own answer) */
  currentUserId?: string;
}

const virtueConfig = [
  { id: 'honesty', name: 'Честность', color: 'blue', emoji: '💎' },
  { id: 'wisdom', name: 'Мудрость', color: 'purple', emoji: '🧠' },
  { id: 'courage', name: 'Смелость', color: 'red', emoji: '🦁' },
  { id: 'justice', name: 'Справедливость', color: 'green', emoji: '⚖️' },
] as const;

export function ReviewStage({
  answers,
  timeRemaining,
  totalTime = 120,
  currentRound,
  totalRounds,
  onSubmitRatings,
  disabled = false,
  currentUserId,
}: ReviewStageProps) {
  const [ratings, setRatings] = useState<Record<string, VirtueRating>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter out current user's answer
  const answersToReview = answers.filter(a => a.playerId !== currentUserId);
  const currentAnswer = answersToReview[currentIndex];
  const totalAnswers = answersToReview.length;

  const handleRatingChange = useCallback((playerId: string, virtue: keyof VirtueRating, value: number) => {
    setRatings(prev => ({
      ...prev,
      [playerId]: {
        ...(prev[playerId] || { honesty: 0, wisdom: 0, courage: 0, justice: 0 }),
        [virtue]: value,
      },
    }));
  }, []);

  const handleNext = () => {
    if (currentIndex < totalAnswers - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting || disabled) return;
    
    setIsSubmitting(true);
    try {
      await onSubmitRatings(ratings);
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentRating = currentAnswer ? ratings[currentAnswer.playerId] : null;
  const allRated = answersToReview.every(a => ratings[a.playerId]);
  const timeProgress = (timeRemaining / totalTime) * 100;
  const isLowTime = timeRemaining <= 15;

  if (totalAnswers === 0) {
    return (
      <div className="flex items-center justify-center p-12">
        <p className="text-secondary">Нет ответов для оценки</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Оценка ответов</h2>
          <p className="text-secondary">
            Раунд {currentRound} из {totalRounds} • Ответ {currentIndex + 1} из {totalAnswers}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-mono font-bold ${isLowTime ? 'text-destructive animate-pulse' : 'text-foreground'}`}>
            {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
          </div>
          <Progress value={timeProgress} className="w-24 h-2" />
        </div>
      </div>

      {/* Progress dots */}
      <div className="flex justify-center gap-2">
        {answersToReview.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`w-3 h-3 rounded-full transition-all ${
              idx === currentIndex
                ? 'bg-primary scale-125'
                : ratings[answersToReview[idx].playerId]
                  ? 'bg-success'
                  : 'bg-muted'
            }`}
            aria-label={`Перейти к ответу ${idx + 1}`}
          />
        ))}
      </div>

      {/* Current Answer */}
      {currentAnswer && (
        <Card className="border-2 border-secondary/20">
          <CardHeader className="bg-secondary/5">
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">📝</span>
              <span>Ответ игрока: {currentAnswer.playerName}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <p className="text-lg leading-relaxed whitespace-pre-wrap">
              {currentAnswer.answer}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Rating Sliders */}
      {currentAnswer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">⭐</span>
              <span>Оцените по добродетелям</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {virtueConfig.map(virtue => (
              <div key={virtue.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 font-medium">
                    <span>{virtue.emoji}</span>
                    <span>{virtue.name}</span>
                  </label>
                  <Badge variant="secondary">
                    {currentRating?.[virtue.id as keyof VirtueRating] || 0} / 10
                  </Badge>
                </div>
                <Slider
                  value={currentRating?.[virtue.id as keyof VirtueRating] || 0}
                  min={0}
                  max={10}
                  step={1}
                  onChange={(value) => handleRatingChange(
                    currentAnswer.playerId,
                    virtue.id as keyof VirtueRating,
                    value
                  )}
                  disabled={disabled}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          onClick={handlePrev}
          disabled={currentIndex === 0}
        >
          ← Предыдущий
        </Button>

        {currentIndex === totalAnswers - 1 ? (
          <Button
            onClick={handleSubmit}
            disabled={!allRated || disabled || isSubmitting}
            loading={isSubmitting}
            size="lg"
          >
            Отправить оценки
          </Button>
        ) : (
          <Button
            onClick={handleNext}
          >
            Следующий →
          </Button>
        )}
      </div>
    </div>
  );
}

export default ReviewStage;
