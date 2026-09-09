import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, Button, Textarea, Progress } from '../../ui';

export interface AnswerStageProps {
  /** The question/scenario to answer */
  question: string;
  /** Optional question category */
  category?: string;
  /** Time remaining in seconds */
  timeRemaining: number;
  /** Total time for this phase in seconds */
  totalTime?: number;
  /** Current round number */
  currentRound: number;
  /** Total number of rounds */
  totalRounds: number;
  /** Character limit for answer */
  maxLength?: number;
  /** Callback when answer is submitted */
  onSubmit: (answer: string) => void;
  /** Whether input is disabled */
  disabled?: boolean;
  /** Whether answer has already been submitted */
  hasSubmitted?: boolean;
}

export function AnswerStage({
  question,
  category,
  timeRemaining,
  totalTime = 60,
  currentRound,
  totalRounds,
  maxLength = 500,
  onSubmit,
  disabled = false,
  hasSubmitted = false,
}: AnswerStageProps) {
  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!answer.trim() || isSubmitting || disabled || hasSubmitted) return;
    
    setIsSubmitting(true);
    try {
      await onSubmit(answer.trim());
    } finally {
      setIsSubmitting(false);
    }
  };

  const timeProgress = (timeRemaining / totalTime) * 100;
  const isLowTime = timeRemaining <= 10;
  const characterCount = answer.length;
  const isOverLimit = characterCount > maxLength;

  return (
    <div className="space-y-6">
      {/* Header with timer and round info */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Ответ на вопрос</h2>
          <p className="text-secondary">
            Раунд {currentRound} из {totalRounds}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-3xl font-mono font-bold ${isLowTime ? 'text-destructive animate-pulse' : 'text-foreground'}`}>
            {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
          </div>
          <Progress value={timeProgress} className="w-24 h-2" />
        </div>
      </div>

      {/* Question Card */}
      <Card className="border-2 border-primary/20">
        <CardHeader className="bg-primary/5">
          <CardTitle className="flex items-center gap-2">
            <span className="text-2xl">❓</span>
            <span>Вопрос</span>
            {category && (
              <span className="ml-auto text-sm font-normal text-secondary px-2 py-1 bg-muted rounded">
                {category}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-lg leading-relaxed">{question}</p>
        </CardContent>
      </Card>

      {/* Answer Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <span className="text-2xl">✍️</span>
            <span>Ваш ответ</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Напишите ваш ответ здесь..."
            rows={5}
            disabled={disabled || hasSubmitted || isSubmitting}
            className="resize-none"
          />
          
          <div className="flex items-center justify-between">
            <span className={`text-sm ${isOverLimit ? 'text-destructive' : 'text-secondary'}`}>
              {characterCount} / {maxLength} символов
            </span>
            
            <Button
              onClick={handleSubmit}
              disabled={!answer.trim() || isOverLimit || disabled || hasSubmitted || isSubmitting}
              loading={isSubmitting}
              size="lg"
            >
              {hasSubmitted ? 'Ответ отправлен ✓' : 'Отправить ответ'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tips */}
      <div className="text-sm text-secondary bg-muted p-4 rounded-lg">
        <p className="font-medium mb-2">💡 Советы:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Старайтесь дать развёрнутый ответ</li>
          <li>Учитывайте этические аспекты ситуации</li>
          <li>Будьте честны в своих рассуждениях</li>
        </ul>
      </div>
    </div>
  );
}

export default AnswerStage;
