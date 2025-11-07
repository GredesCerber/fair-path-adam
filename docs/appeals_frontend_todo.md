# Appeals Phase - Frontend Implementation TODO

## Overview
The backend infrastructure for the Appeals phase is complete and production-ready. This document outlines the remaining frontend work needed to complete the feature.

## Completed Backend Infrastructure

### Game Engine (RoundEngine)
- ✅ `submitAppeal`: Create new appeal in DISCUSSION stage
- ✅ `addAppealComment`: Add discussion messages (DISCUSSION stage only)
- ✅ `addAppealVote`: Record votes with tally (VOTING stage only)
- ✅ `advanceAppealStage`: Transition DISCUSSION → VOTING
- ✅ `resolveAppeal`: Finalize appeal with host decision

### Backend Services
- ✅ Socket handlers for all `game:appeal:*` events
- ✅ Permission checks (host-only advancement, no self-voting)
- ✅ Timer scheduling for appeal phases
- ✅ Persistence in round state

### Frontend Hooks
- ✅ `useGameFlow`: Subscribes to appeal events
- ✅ State management for `activeAppeal` and `appealHistory`
- ✅ Type-safe event handlers

## TODO: Frontend UI Components

### 1. Appeal Action Methods in `useGameFlow.ts`

Add these methods to the hook's return value:

```typescript
const startAppeal = useCallback(
  async (answerId: string, tone: RoundAppealTone, reason?: string) => {
    if (!roomId || !state?.currentRound) return;
    
    socketClient.emit(
      'game:appeal:start',
      {
        roomId,
        roundNumber: state.currentRound.roundNumber,
        answerId,
        playerId: selfPlayerId, // From context
        tone,
        reason,
      },
      (ack) => {
        if (ack?.ok) {
          // Success
        } else if (ack?.error) {
          setError(ack.error.message ?? ack.error.code);
        }
      }
    );
  },
  [roomId, state, selfPlayerId]
);

const commentOnAppeal = useCallback(
  async (appealId: string, message: string) => {
    if (!roomId || !state?.currentRound) return;
    
    socketClient.emit(
      'game:appeal:comment',
      {
        roomId,
        roundNumber: state.currentRound.roundNumber,
        appealId,
        authorId: selfPlayerId,
        message,
      },
      (ack) => {
        if (!ack?.ok && ack?.error) {
          setError(ack.error.message ?? ack.error.code);
        }
      }
    );
  },
  [roomId, state, selfPlayerId]
);

const voteOnAppeal = useCallback(
  async (appealId: string, choice: RoundAppealVoteChoice) => {
    if (!roomId || !state?.currentRound) return;
    
    socketClient.emit(
      'game:appeal:vote',
      {
        roomId,
        roundNumber: state.currentRound.roundNumber,
        appealId,
        voterId: selfPlayerId,
        choice,
      },
      (ack) => {
        if (!ack?.ok && ack?.error) {
          setError(ack.error.message ?? ack.error.code);
        }
      }
    );
  },
  [roomId, state, selfPlayerId]
);

const advanceAppealToVoting = useCallback(
  async (appealId: string, deadlineSeconds?: number) => {
    if (!roomId || !state?.currentRound) return;
    
    socketClient.emit(
      'game:appeal:advance',
      {
        roomId,
        roundNumber: state.currentRound.roundNumber,
        appealId,
        actorId: selfPlayerId,
        targetStage: 'VOTING',
        deadlineSeconds,
      },
      (ack) => {
        if (!ack?.ok && ack?.error) {
          setError(ack.error.message ?? ack.error.code);
        }
      }
    );
  },
  [roomId, state, selfPlayerId]
);

const resolveAppeal = useCallback(
  async (
    appealId: string,
    status: 'RESOLVED' | 'REJECTED',
    finalJustice?: number,
    finalResponsibility?: number,
    notes?: string
  ) => {
    if (!roomId || !state?.currentRound) return;
    
    socketClient.emit(
      'game:appeal:resolve',
      {
        roomId,
        roundNumber: state.currentRound.roundNumber,
        appealId,
        actorId: selfPlayerId,
        status,
        finalJustice,
        finalResponsibility,
        notes,
      },
      (ack) => {
        if (!ack?.ok && ack?.error) {
          setError(ack.error.message ?? ack.error.code);
        }
      }
    );
  },
  [roomId, state, selfPlayerId]
);

// Add to return object:
return {
  // ... existing
  startAppeal,
  commentOnAppeal,
  voteOnAppeal,
  advanceAppealToVoting,
  resolveAppeal,
} as const;
```

### 2. AppealPanel Component

**File:** `apps/frontend/components/appeals/AppealPanel.tsx`

**Props:**
```typescript
interface AppealPanelProps {
  appeal: RoundAppeal;
  card: GameVirtueCard;
  answer: GameRoundAnswer;
  isAppellant: boolean;
  isHost: boolean;
  selfPlayerId: string;
  onComment: (message: string) => void;
  onVote: (choice: RoundAppealVoteChoice) => void;
  onAdvanceToVoting?: () => void;
  onResolve?: (status: 'RESOLVED' | 'REJECTED', notes?: string) => void;
}
```

**Layout:**
- Three-column layout
- Left: AppealChat (discussion messages)
- Center: AppealCardDisplay (card info, original answer, revision)
- Right: AppealVoting (vote buttons) or AppealHostPanel (host controls)
- Bottom: AppealTimer (countdown)

### 3. AppealCardDisplay Component

**File:** `apps/frontend/components/appeals/AppealCardDisplay.tsx`

**Props:**
```typescript
interface AppealCardDisplayProps {
  card: GameVirtueCard;
  answer: GameRoundAnswer;
  appeal: RoundAppeal;
}
```

**Content:**
- Card title and description
- Original answer text
- Appeal tone badge (calm/diplomatic/firm)
- Appeal reason (if provided)
- Revision field (if appeal has revision)

### 4. AppealChat Component

**File:** `apps/frontend/components/appeals/AppealChat.tsx`

**Props:**
```typescript
interface AppealChatProps {
  messages: RoundAppealDiscussionMessage[];
  canComment: boolean; // Only in DISCUSSION stage
  onSendMessage: (message: string) => void;
}
```

**Features:**
- Scrollable message list
- Message composer with text area
- Disabled when stage != DISCUSSION
- Auto-scroll to bottom on new messages

### 5. AppealVoting Component

**File:** `apps/frontend/components/appeals/AppealVoting.tsx`

**Props:**
```typescript
interface AppealVotingProps {
  appeal: RoundAppeal;
  canVote: boolean; // Stage == VOTING && not appellant
  hasVoted: boolean;
  myVote?: RoundAppealVoteChoice;
  onVote: (choice: RoundAppealVoteChoice) => void;
}
```

**Content:**
- Three buttons: INCREASE, KEEP, DECREASE
- Vote summary (if available): "2 increase, 1 keep, 0 decrease"
- Disabled if already voted or not in voting stage
- Visual indicator of user's vote

### 6. AppealHostPanel Component

**File:** `apps/frontend/components/appeals/AppealHostPanel.tsx`

**Props:**
```typescript
interface AppealHostPanelProps {
  appeal: RoundAppeal;
  onAdvanceToVoting: () => void;
  onResolve: (status: 'RESOLVED' | 'REJECTED', notes?: string) => void;
}
```

**Content:**
- DISCUSSION stage:
  - "Advance to Voting" button
- VOTING stage:
  - Vote summary display
  - Majority recommendation
  - "Accept Majority" button
  - "Override" section with manual inputs
  - Resolution notes textarea
  - "Resolve" / "Reject" buttons

### 7. AppealTimer Component

**File:** `apps/frontend/components/appeals/AppealTimer.tsx`

**Props:**
```typescript
interface AppealTimerProps {
  stage: RoundAppealStage;
  discussionEndsAt?: string | null;
  votingEndsAt?: string | null;
}
```

**Content:**
- Display countdown based on current stage
- Visual warning when < 10 seconds
- "Time's up!" message when expired

### 8. Integration with GameFlowView

**File:** `apps/frontend/components/GameFlowView.tsx`

**Changes needed:**
1. Import AppealPanel
2. Check for activeAppeal in state
3. Show AppealPanel when appeal is active
4. Add "Appeal" button in results phase (if user has an answer and no active/pending appeal)

```typescript
// In results phase rendering:
{currentRound.phase === 'results' && (
  <>
    {currentRound.activeAppeal ? (
      <AppealPanel
        appeal={currentRound.activeAppeal}
        card={/* find card from assignments */}
        answer={/* find answer */}
        isAppellant={currentRound.activeAppeal.playerId === self?.id}
        isHost={isHost}
        selfPlayerId={self?.id ?? ''}
        onComment={commentOnAppeal}
        onVote={voteOnAppeal}
        onAdvanceToVoting={isHost ? () => advanceAppealToVoting(currentRound.activeAppeal.id) : undefined}
        onResolve={isHost ? (status, notes) => resolveAppeal(currentRound.activeAppeal.id, status, undefined, undefined, notes) : undefined}
      />
    ) : (
      <>
        {/* Results display */}
        {canAppeal && (
          <button onClick={handleStartAppeal}>
            {t('gameFlow.appealButton')}
          </button>
        )}
      </>
    )}
  </>
)}
```

## Localization Strings

### `apps/frontend/public/locales/ru/common.json`

Add these keys:

```json
{
  "appeals": {
    "title": "Апелляция",
    "tones": {
      "calm": "Спокойный",
      "diplomatic": "Дипломатичный",
      "firm": "Твёрдый"
    },
    "stages": {
      "DISCUSSION": "Обсуждение",
      "VOTING": "Голосование",
      "RESOLVED": "Разрешено"
    },
    "startAppeal": "Подать апелляцию",
    "selectTone": "Выберите тон:",
    "reason": "Причина (необязательно):",
    "reasonPlaceholder": "Объясните, почему вы подаёте апелляцию...",
    "submitAppeal": "Отправить апелляцию",
    "discussion": {
      "title": "Обсуждение",
      "messagePlaceholder": "Напишите сообщение...",
      "send": "Отправить",
      "onlyInDiscussion": "Комментарии доступны только на этапе обсуждения"
    },
    "voting": {
      "title": "Голосование",
      "increase": "Увеличить",
      "keep": "Оставить",
      "decrease": "Уменьшить",
      "yourVote": "Ваш голос:",
      "summary": "{{increase}} за увеличение, {{keep}} за сохранение, {{decrease}} за уменьшение",
      "cannotVoteOwn": "Вы не можете голосовать по своей апелляции",
      "alreadyVoted": "Вы уже проголосовали"
    },
    "host": {
      "advanceToVoting": "Перейти к голосованию",
      "majority": "Большинство рекомендует: {{recommendation}}",
      "acceptMajority": "Принять решение большинства",
      "override": "Переопределить решение",
      "resolutionNotes": "Примечания к решению:",
      "resolve": "Принять апелляцию",
      "reject": "Отклонить апелляцию"
    },
    "timer": {
      "discussionEndsIn": "Обсуждение закончится через {{time}}",
      "votingEndsIn": "Голосование закончится через {{time}}",
      "timesUp": "Время вышло!"
    },
    "notifications": {
      "appealStarted": "Апелляция начата",
      "appealResolved": "Апелляция разрешена",
      "appealRejected": "Апелляция отклонена"
    }
  }
}
```

### `apps/frontend/public/locales/kz/common.json`

Add equivalent Kazakh translations.

## Testing Checklist

### Unit Tests
- [ ] Test appeal action methods in isolation
- [ ] Test component rendering with different appeal stages
- [ ] Test permission checks (can comment, can vote, can resolve)

### Integration Tests
- [ ] Full appeal flow: start → discuss → vote → resolve
- [ ] Test stage transitions
- [ ] Test timer behavior
- [ ] Test vote tally updates

### Manual E2E Testing
- [ ] Start appeal from results phase
- [ ] Add comments in discussion stage
- [ ] Advance to voting stage
- [ ] Submit votes from multiple players
- [ ] Host accepts majority decision
- [ ] Host overrides majority decision
- [ ] Check scoreboard updates after resolution
- [ ] Check appeal history is preserved

## Estimated Effort

- **Appeal Action Methods:** 1 hour
- **UI Components:** 4 hours
  - AppealPanel: 1 hour
  - AppealCardDisplay: 30 min
  - AppealChat: 1 hour
  - AppealVoting: 30 min
  - AppealHostPanel: 1 hour
  - AppealTimer: 30 min
- **GameFlowView Integration:** 30 min
- **Localization:** 30 min
- **Testing:** 2 hours
- **Total:** ~8 hours

## Notes

- Backend is fully implemented and tested
- All socket events are wired and type-safe
- Frontend hooks are ready for UI integration
- Focus on clean, reusable components
- Ensure mobile responsiveness
- Follow existing UI patterns in GameFlowView
