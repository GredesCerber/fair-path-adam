# Appeals Stage Concept

## Purpose
- Give players a structured channel to challenge perceived unfair ratings while reinforcing fairness, responsibility, and respectful dialogue.
- Provide moderators/hosts with clear visibility into appeal context and authority to finalize outcomes.
- Capture appeal history for long-term analytics and player feedback loops.

## Stage Overview
1. **Trigger**
   - Available only after round results phase.
   - Player who authored an answer may request an appeal once per answer.
   - Request requires selecting a communication tone (`calm`, `diplomatic`, `firm`) and optional rationale.
2. **Appeal Session**
   - Mini-round opens for the specific answer.
   - UI surface splits into: center (card + answer), left (discussion/chat), right (vote panel).
   - Countdown timer (default 60s, configurable via room settings) governs discussion phase.
   - Chat supports lightweight messages scoped to appeal; host and reviewers can post prompts.
   - Appealing player may submit one revised answer snippet (optional, logged).
3. **Re-Vote Phase**
   - After timer or host action, panel reveals three options for reviewers (excluding the appealing player):
     - Increase score (+Δ)
     - Keep score (0)
     - Decrease score (-Δ, rarely used)
   - Vote weights mirror original impact bounds; engine records vote counts and deltas.
4. **Host Resolution**
   - Host sees aggregate suggestions and previous score vs. proposed new totals.
   - Host can accept majority or override manually, entering final score and notes.
   - Resolution captured with moderator identity, updated score, and optional notes.
5. **Post-Appeal**
   - Final score propagates to scoreboard and history.
   - Game timeline logs structured entry (player, card id, delta).
   - Player receives toast/notification about new result.

## Domain Changes
- `RoundAppeal` extended with:
  - `tone`, `submittedScore`, `resolvedScore`
  - association to discussion thread id and optional revised answer id
  - status lifecycle: `PENDING → VOTING → RESOLVED/REJECTED`
- New shared payloads:
  - `RoundAppealDiscussionMessage`
  - `RoundAppealVote` + aggregated results
  - `RoundAppealFinalizedPayload`
- Engine tracks appeal session state within a round, including timers and vote tallies.

## Backend Tasks
- **Game Engine**
  - Validate submission tone, restrict to scoring/complete phases.
  - Store original rating snapshot and allow single revision of answer text.
  - Manage appeal timer; emit socket events for start, discussion updates, voting, completion.
  - Recalculate scores upon host decision; update scoreboard/final results if needed.
- **Round Session Service**
  - Orchestrate timers (start/stop appeal window, transition to voting).
  - Persist chat messages (ephemeral map or DB depending on requirements).
  - Provide commands: `appeal:start`, `appeal:comment`, `appeal:vote`, `appeal:finalize`.
  - Log history entries and broadcast via `round:timeline`.
- **Socket Layer**
  - New events under `round:appeal:*` namespace for discussion, votes, updates.
  - Guard rails: prevent multiple active appeals, ensure permissions (no self-voting, host-only finalization).

## Frontend Tasks
- Extend `useRoundState` / `useGameFlow` to subscribe to appeal events and expose session data (timer, votes, chat).
- Build `AppealPanel` component implementing layout (card center, chat left, vote right, timer footer).
- Integrate panel into `GameFlowView` results phase with modal or fullscreen overlay; fallback to legacy view disabled when appeal active.
- Add chat composer, tone-selection UI, answer revision form (single submission per appeal).
- Provide host control panel with vote summary, manual adjustment inputs, and finalize button.
- Display toast + timeline entry upon resolution; surface badge in round history.
- Update localization bundles (`common.json` ru/kz) with new strings.

## Data Persistence & Audit
- Appeals stored alongside round state; snapshot original score and final delta.
- Discussion messages optionally kept in transient store; summary (e.g., count) recorded in timeline.
- Analytics hooks: track number of appeals, average delta, resolution times.

## Timers & Configuration
- Default appeal discussion timer: 60s (configurable via room settings under "Appeal duration").
- Host may end discussion early; timer auto-transitions to voting when expires.
- Voting window: 30s default; host can finalize earlier once quorum reached.

## Edge Cases & Safeguards
- Prevent appeals if round already archived/final phase scoreboard locked (except host override).
- If host disconnects, timer auto-resolves according to majority vote.
- Spectators observe but cannot chat/vote; bot participants ignored.
- If no reviewers submit votes, host must manually decide (UI indicates missing votes).

## Open Questions
1. Persist chat threads beyond session? (current plan: optional, store minimal metadata only).
2. How to quantify vote deltas (fixed increments vs. slider)? Proposal: +/- max 2 points or 30% of card weight—needs confirmation.
3. Should multiple appeals per round be allowed concurrently? Current assumption: sequential (queue new appeal after current resolves).
4. Notification channel for offline players—push/email future idea.

## Next Steps
- Finalize scoring delta rules with stakeholders.
- Align Prisma schema changes (appeal table extensions, discussion messages table).
- Implement shared types & engine support, followed by backend wiring and front-end UI.
- Add comprehensive tests (engine unit, backend integration, UI snapshots) before rollout.
