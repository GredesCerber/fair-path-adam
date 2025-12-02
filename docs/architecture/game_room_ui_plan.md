# Game Room UI Replan ("Path of Adal Azamat")

## 1. Goals

- Align the in-room experience with the new personalised round flow (write answers, evaluate anonymously).
- Provide a clean, board-game inspired layout that highlights player collaboration and fairness metrics.
- Reduce cognitive load by splitting the screen into consistent regions that react to the active stage.

## 2. Visual Language Summary

- Palette anchors: light blue (trust), warm gold (fairness), soft mint (responsibility). Keep contrast AA-compliant.
- Components rendered as soft cards with rounded corners and subtle elevation.
- Stage transitions use fade/slide animations edged at 200 ms to keep interactions snappy.
- Optional dark / night mode reuses structural hierarchy with inverted palette.

## 3. Screen Layout (Desktop, responsive baseline 1280 px)

- **Top Bar** (sticky): room name, round/phase label, global timer, host-only room settings button.
- **Left Rail** (256 px): ordered player list with avatar, display name, virtue counters (⚖ honesty, 🤝 responsibility). Hover or tap opens a mini card with latest answer summary and evaluation stats.
- **Main Stage** (flex column): swaps content per phase while keeping consistent footer controls.
- **Right Rail** (288 px): chat, contextual tips, and later an appeal thread surface.

## 4. Phase-specific Panels

### 4.1 Answer Stage (`COLLECTING`)

- Personal situation card (`CardSituation`) shows prompt, virtue impact, difficulty.
- Answer composer (`AnswerPanel`): multiline input with character counter, submission CTA, and disabled state after send.
- Stage footer displays stage progress + "All players submitted" indicator when applicable.

### 4.2 Review Stage (`REVIEW`)

- Anonymous assignment card (`EvaluationPanel`) with borrowed prompt, hidden author, and scoring slider (0..maxScore) plus quick actions (+/- buttons).
- Display impact hints and current tentative score before send.
- Secondary section shows "awaiting other players" meter (progress ring or list).

### 4.3 Round Results (`SCORING` -> `COMPLETE`)

- Result table summarising answer scores, received votes, breakdown by virtue track.
- Appeal entry point per answer, leading to modal/side sheet with discussion thread.

### 4.4 Game Wrap-up (`FINISHED`)

- Final scoreboard with titles (Most Honest, Most Responsible, Sage) plus call-to-action buttons (Restart, Back to Lobby).

## 5. Component Inventory

1. `TopBar`
   - Props: `roomName`, `roundIndex`, `roundLimit`, `phase`, `timer`, `isHost`.
   - Emits: `onOpenSettings`.
   - Data sources: `useRoomState`, `useRoundState` timers, `useGameSession` for phase.
2. `PlayerList`
   - Props: `players`, `spectators`, `assignments`, `scores`.
   - Emits: `onHoverPlayer(playerId)` -> feeds `PlayerMiniCard`.
   - Handles status badges (host, bot, ready) and virtue counters.
3. `PlayerMiniCard`
   - Props: `player`, `lastAnswer`, `lastScore`, `assignmentSummary`.
   - Displayed inside tooltip/popover with 250 px max width.
4. `CardSituation`
   - Props: `prompt`, `impact`, `difficulty`, `guidance`.
   - Supports both personal assignment and review card mode (title + metadata).
5. `AnswerPanel`
   - Props: `value`, `maxLength`, `pending`, `error`, `disabled`.
   - Emits: `onChange`, `onSubmit`.
   - Integrates autosave copy (localStorage) for resilience.
6. `EvaluationPanel`
   - Props: `answer`, `assignment`, `currentScore`, `pending`, `error`.
   - Emits: `onScoreChange`, `onSubmit`, `onReset`.
   - Includes slider (0..maxScore) + discrete increment buttons.
7. `StageProgress`
   - Props: `total`, `completed`, `label`.
   - Reused for answer completion and review submissions.
8. `ResultsTable`
   - Props: `summary`, `scores`, `round`, `assignments`.
   - Emits: `onAppeal(answerId)`.
9. `AppealModal`
   - Props: `answer`, `votes`, `history`, `open`.
   - Emits: `onClose`, `onSubmitAppeal` (future backend).
10. `FinalTitles`
    - Props: `winners`, `scores`, `virtueTotals`.
    - Displays trophy badges and call-to-action buttons.
11. `ChatPanel`
    - Reuses existing chat logic with layout adjustments for right rail.
12. `SettingsButton`
    - Wraps host-only dropdown linking to existing settings modal.

### Component Data Contracts

| Component         | Primary Hook(s)                               | Shape                                                                        |
| ----------------- | --------------------------------------------- | ---------------------------------------------------------------------------- |
| `TopBar`          | `useRoomState`, `useRoundState`               | `{ room: { name }, round: { index, limit, phase }, timers: RoomTimerState }` |
| `CardSituation`   | `useRoundState` assignments                   | `RoundAssignmentDetails` + scenario metadata                                 |
| `AnswerPanel`     | local component state + `submitAnswer` socket | text (string), ack state                                                     |
| `EvaluationPanel` | `useRoundState` votes + assignments           | `{ answerId, answerText, maxScore, currentVote }`                            |
| `ResultsTable`    | `roundState.summary`                          | `RoundSummary` mapping answer → deltas                                       |
| `FinalTitles`     | `gameState.scoreboard`                        | aggregated virtue points                                                     |

## 6. Interaction Flow

1. **Load game room** → render `TopBar`, `PlayerList`, `ChatPanel`, empty `MainStage` placeholder.
2. **Answer stage** → mount `CardSituation` + `AnswerPanel`. Monitor submission to lock input, dispatch notifications, and animate transition when stage completes.
3. **Review stage** → swap to `EvaluationPanel`, prefill assignment details, manage slider state, send payload to socket, display confirmation.
4. **Results** → show `ResultsTable`, push virtue deltas, allow appeals.
5. **Final** → show scoreboard + titles; provide CTAs.

## 7. Data & Event Mapping

- **Answer submission**: `answer:submit` socket (already implemented). UI must handle ack success (lock input) and ack error (surface toast).
- **Vote submission**: `vote:submit` (weight limited by `assignment.maxScore`). On success update `round:votes-updated` results; on error show inline message.
- **Assignments**: `round:assignments` event populates personalised prompts; fallback to legacy flow when missing.
- **Timers**: reuse `RoomTimerState.collect` / `review`; integrate with `StageProgress` to indicate completion vs. time left.
- **Appeals**: placeholder actions linking to forthcoming backend endpoints; UI behind feature flag until ready.

## 7. Implementation Roadmap

### Phase A – Scaffolding (backend untouched) ✅ COMPLETED

- Create UI feature flag (e.g. `ROOM_UI_V2`) to develop iteratively. ✅
- Introduce new components under `apps/frontend/components/room-v2/` while keeping existing GameView intact. ✅
- Extend `GameView` to delegate to v2 layout when flag enabled and required data (assignments) available. ✅

**Implemented components:**
- `StageCanvas.tsx` — swappable stage container with sticky header/footer
- `StageHeader`, `StageFooter` — standard header/footer for stages
- `CardSituation` — situation card with virtue impacts display
- `RightRail.tsx` — tabbed sidebar for chat/appeals/tips
- `ChatPanel`, `TipsPanel` — chat and tips panel components

### Phase B – Answer Stage Refresh ✅ COMPLETED

- Implement `TopBar`, `PlayerList`, `CardSituation`, `AnswerPanel` with existing hooks (`useRoomState`, `useRoundState`). ✅
- Wire submission flow, ensure disabled state honours backend acknowledgement. ✅
- Update locales with new copy (ru/kz). ✅

**Implemented components:**
- `AnswerPanel.tsx` — multiline input with autosave (localStorage), character count, min/max validation, Ctrl+Enter submit

### Phase C – Review Stage Experience ✅ COMPLETED

- Build `EvaluationPanel` with slider input and weight validation. ✅
- Display assignment hints (impact, maxScore) and pending status indicator. ✅
- Animate stage transition and integrate progress meter. ✅

**Implemented components:**
- `EvaluationPanel.tsx` — virtue sliders with +/- buttons, total score display, locked state
- `ProgressMeter` — completion status with visual progress bar

### Phase D – Results & Appeals ✅ COMPLETED

- Implement `ResultsTable` using round summary payload, surface appeal button stub. ✅
- Design `AppealModal` skeleton hooking into planned backend endpoints. ✅

**Implemented components:**
- `ResultsTable.tsx` — dashboard-style table with sorting, self-highlight, appeal status badges

### Phase E – Wrap-up and Theming ✅ COMPLETED

- Add final titles UI, hook into `gameState` data once available. ✅
- Polish theme (soft shadows, palette tokens), ensure night mode toggle extends existing theme infrastructure. ✅

**Implemented components:**
- `FinalTitles.tsx` — title cards with trophies, final scoreboard, restart/lobby CTAs

### Phase F – Responsive & QA ✅ COMPLETED

- Optimise layout for tablet/mobile (collapse side rails, move chat to drawer). ✅
- Run regression tests, visual snapshots, localisation pass. ✅

**Implemented components:**
- `RoomMobileNav.tsx` — bottom navigation bar for mobile with players/timeline/info tabs
- `RoomMobileSheet.tsx` — drawer/sheet overlay for mobile sidebars
- `useIsMobile()` hook — responsive detection at 768px breakpoint
- Mobile-specific padding and bottom nav offset in `RoomLayout`
- Sticky timer/CTA preserved on mobile via `RoomExperience` top bar
- Left/right rails transform to drawer panels on mobile screens
- ROOM_UI_V2 flag enabled by default

### Phase G – Appeals & Post-game polish (optional, backlog)

- Implement appeal persistence once backend API lands.
- Enhance final titles with dynamic assets and shareable summary export.

## 8. Dependencies & Notes

- Relies on existing personalised assignment events (`round:assignments`) already emitted by backend.
- Timers should reuse `RoomTimerState.review` and `collect` values, avoid duplicating countdown logic.
- Consider incremental rollout by hosting v2 behind user setting or per-room toggle until parity validated.

## 9. Next Actions

1. Finalise UI tokens (colour variables, typography) to feed into Tailwind config.
2. Kick off Phase A scaffold PR.
3. Schedule design review before moving past Phase C to validate evaluation workflow UX.
4. Coordinate with backend on appeal API contract before Phase D.
