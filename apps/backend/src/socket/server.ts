import type http from 'http';
import { Server, Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketAck,
  SocketErrorPayload,
  RoomConfigChangedPayload,
  RoomPhaseChangedPayload,
  RoomStatePayload,
  RoomDeletedPayload,
  RoundAssignmentsPayload,
  RoundState,
  SyncBundlePayload,
  RoomTimelineEvent,
  GameStatePayload,
  RoomTimerInfo,
  RoundAutomationSnapshot,
  GameRoundLifecycleEventPayload,
  GameRoundResultsEventPayload,
  GameAppealSessionPayload,
  GameAppealDiscussionEventPayload,
  GameAppealVoteEventPayload,
  GameAppealStageEventPayload,
  GameAppealResolvedEventPayload,
  GameStatsCommittedPayload,
} from '@fairpath/shared';
import {
  createRoom,
  joinRoom,
  leaveRoom,
  toggleReady,
  startRoom,
  getRoomState,
  updateRoomConfig,
  listRooms,
  deleteRoom,
  syncRoomRoundPhase,
  applyRoundOutcome,
  commitFinalScoreboard,
} from '../services/roomService';
import { prisma } from '../lib/prisma';
import {
  getGameState,
  hasGameSession,
  startGameSession,
  submitChoiceForRoom,
} from '../services/gameSessionService';
import {
  ensureRoundSession,
  getRoundState as getRoundSessionState,
  submitAnswer as submitRoundAnswer,
  submitVote as submitRoundVote,
  submitAppeal as submitRoundAppeal,
  resolveAppeal as resolveRoundAppeal,
  addAppealComment as addRoundAppealComment,
  addAppealVote as addRoundAppealVote,
  advanceAppealStage as advanceRoundAppealStage,
  advanceRoundPhase as advanceRoundPhaseSession,
  resolveNextHost,
  getPendingAutomation,
  registerRoundPhaseAdvanceListener,
  buildAssignmentsPayloadFromState,
  getRoundAssignmentsPayload,
} from '../services/roundSessionService';
import {
  applyGameFlowAppeal,
  endGameFlowRound,
  nextGameFlowRound,
  onGameFlowEvent,
  startGameFlowRound,
  submitGameFlowAnswer,
  submitGameFlowRating,
  syncAppealDiscussion,
  syncAppealResolved,
  syncAppealSession,
  syncAppealStage,
  syncAppealVote,
  syncGameFlowState,
  commitGameFlowFinalResults,
} from '../services/gameFlowService';
import type { AdvanceRoundPhaseResult } from '../services/roundSessionService';
import { roomManager } from '../services/roomManager';
import { extractAccessTokenFromHeaders, verifyAccessToken } from '../lib/jwt';
import type { AccessTokenClaims } from '../lib/jwt';

type SocketData = {
  userId?: string;
  email?: string;
  sessionId?: string | null;
  roles?: string[];
  lastHeartbeatAt?: number;
};

type TypedServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;
type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

// Socket.IO server handlers for room lifecycle events. Emits room state snapshots and provides
// structured acknowledgements/errors matching shared socket types.
export function registerSocketServer(server: http.Server) {
  const io: TypedServer = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(server, {
    cors: {
      origin: process.env.FRONTEND_URL ?? 'http://localhost:3200',
      credentials: true,
    },
  });

  onGameFlowEvent('game:flowState', (payload) => {
    io.to(payload.roomId).emit('game:flowState', payload);
  });

  onGameFlowEvent('round:start', (payload) => {
    io.to(payload.roomId).emit('round:start', payload);
  });

  onGameFlowEvent('round:collecting', (payload) => {
    io.to(payload.roomId).emit('round:collecting', payload);
  });

  onGameFlowEvent('round:review', (payload) => {
    io.to(payload.roomId).emit('round:review', payload);
  });

  onGameFlowEvent('round:results', (payload) => {
    io.to(payload.roomId).emit('round:results', payload);
  });

  onGameFlowEvent('game:finalResults', (payload) => {
    io.to(payload.roomId).emit('game:finalResults', payload);
  });

  onGameFlowEvent('game:statsCommitted', (payload) => {
    io.to(payload.roomId).emit('game:statsCommitted', payload);
  });

  onGameFlowEvent('game:appeal-session', (payload) => {
    io.to(payload.roomId).emit('game:appeal-session', payload);
  });

  onGameFlowEvent('game:appeal-commented', (payload) => {
    io.to(payload.roomId).emit('game:appeal-commented', payload);
  });

  onGameFlowEvent('game:appeal-voted', (payload) => {
    io.to(payload.roomId).emit('game:appeal-voted', payload);
  });

  onGameFlowEvent('game:appeal-stage', (payload) => {
    io.to(payload.roomId).emit('game:appeal-stage', payload);
  });

  onGameFlowEvent('game:appeal-resolved', (payload) => {
    io.to(payload.roomId).emit('game:appeal-resolved', payload);
  });

  async function publishRoundPhaseAdvance(
    roomId: string,
    result: AdvanceRoundPhaseResult,
    reason: string | null,
  ): Promise<void> {
    await syncRoomRoundPhase(roomId, result.state, reason ?? null);
    io.to(roomId).emit('round:phase-changed', result.phase);
    if (result.votes) {
      io.to(roomId).emit('round:votes-updated', result.votes);
    }
    emitRoundState(io, roomId, undefined, result.state);
    if (result.results) {
      io.to(roomId).emit('round:results', result.results);
    }
    emitAutomationSnapshots(io, roomId, result.automation ?? []);
    if (result.summary) {
      await applyRoundOutcome(roomId, result.summary, result.results ?? null);
    }
    await emitRoomState(io, roomId);
    if (result.state.phase === 'COMPLETE') {
      io.to(roomId).emit('round:next-host', resolveNextHost(result.state));
    }
  }

  registerRoundPhaseAdvanceListener(async (roomId, result, reason) => {
    try {
      await publishRoundPhaseAdvance(roomId, result, reason);
    } catch (error) {
      if (process.env.NODE_ENV !== 'production') {
        console.error(
          '[socket] failed to broadcast auto round phase advance',
          error,
        );
      }
    }
  });

  io.on('connection', (socket) => {
    hydrateSocketIdentity(socket);

    socket.on('disconnect', async (reason) => {
      try {
        const userId = socket.data?.userId;
        if (!userId) return;

        const roomIds = Array.from(socket.rooms ?? []).filter(
          (r) => typeof r === 'string' && r !== socket.id,
        );

        for (const roomId of roomIds) {
          try {
            const player = await prisma.player.findFirst({
              where: { roomId, userId },
              select: { id: true, status: true },
            });
            if (!player) continue;

            if (player.status === 'LEFT' || player.status === 'DISCONNECTED') {
              continue;
            }

            await prisma.player.update({
              where: { id: player.id },
              data: { status: 'DISCONNECTED', lastActiveAt: new Date() },
            });

            // Broadcast updated room state so clients see the disconnected player
            try {
              await emitRoomState(io, roomId);
            } catch (err) {
              if (process.env.NODE_ENV !== 'production') {
                console.warn('[socket] failed to emit room state after disconnect', roomId, err);
              }
            }
          } catch (err) {
            if (process.env.NODE_ENV !== 'production') {
              console.warn('[socket] disconnect handler error', err);
            }
          }
        }
      } catch (err) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[socket] disconnect top-level handler error', err, reason);
        }
      }
    });

    socket.on('auth:refresh', (payload, ack) => {
      try {
        if (
          !payload ||
          typeof payload.token !== 'string' ||
          payload.token.trim().length === 0
        ) {
          throw Object.assign(new Error('token_missing'), {
            statusCode: 401,
            code: 'token_missing',
          });
        }
        const claims = verifyAccessToken(payload.token);
        applySocketIdentity(
          socket,
          claims,
          payload.sessionId ?? claims.sessionId ?? null,
        );
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'auth_refresh_failed');
      }
    });

    socket.on('heartbeat:ping', (payload, ack) => {
      const now = Date.now();
      socket.data = socket.data ?? {};
      socket.data.lastHeartbeatAt = now;
      const response = { now: new Date(now).toISOString() };
      if (payload && typeof payload === 'object' && 'lastEventId' in payload) {
        // placeholder for future drift detection; intentionally left as-is
      }
      sendAck(ack, response);
    });

    socket.on('answer:retract', (_payload, ack) => {
      handleSocketError(
        socket,
        ack,
        unsupportedOperationError('not_supported'),
        'answer_retract_failed',
      );
    });

    socket.on('round:timer:override', (_payload, ack) => {
      handleSocketError(
        socket,
        ack,
        unsupportedOperationError('not_supported'),
        'timer_override_failed',
      );
    });

    socket.on('room:transfer-host', (_payload, ack) => {
      handleSocketError(
        socket,
        ack,
        unsupportedOperationError('not_supported'),
        'transfer_host_failed',
      );
    });

    socket.on('room:create', async (payload, ack) => {
      try {
        const hostUserId = resolveOptionalHostUserId(socket);
        const room = await createRoom({
          name: payload.name,
          config: payload.config,
          hostUserId,
        });
        socket.join(room.id);
        const state = await emitRoomState(io, room.id);
        if (state.timeline) {
          socket.emit('room:timeline', state.timeline);
        }
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'create_failed');
      }
    });

    socket.on('room:join', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await joinRoom({
          roomId: payload.roomId,
          code: payload.code,
          role: payload.role,
          password: payload.password,
          displayName: payload.displayName,
          userId,
        });
        socket.join(room.id);
        const state = await emitRoomState(io, room.id);
        if (state.timeline) {
          socket.emit('room:timeline', state.timeline);
        }
        emitGameState(io, room.id);
        emitRoundState(io, room.id, socket);
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'join_failed');
      }
    });

    socket.on('room:leave', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const result = await leaveRoom({ roomId: payload.roomId, userId });
        if (result.deleted) {
          io.to(payload.roomId).emit('room:deleted', result.deleted);
          io.in(payload.roomId).socketsLeave(payload.roomId);
          socket.leave(payload.roomId);
        } else if (result.room) {
          socket.leave(result.room.id);
          await emitRoomState(io, result.room.id);
          emitGameState(io, result.room.id);
        }
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'leave_failed');
      }
    });

    socket.on('room:delete', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const result = await deleteRoom({ roomId: payload.roomId, userId });
        io.to(payload.roomId).emit('room:deleted', result);
        io.in(payload.roomId).socketsLeave(payload.roomId);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'delete_failed');
      }
    });

    socket.on('room:ready', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await toggleReady({
          roomId: payload.roomId,
          userId,
          ready: payload.ready,
        });
        await emitRoomState(io, room.id);
        sendAckVoid(ack);
      } catch (err) {
        handleSocketError(socket, ack, err, 'ready_failed');
      }
    });

    socket.on('room:start', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await startRoom({ roomId: payload.roomId, userId });
        const state = await emitRoomState(io, room.id);
        const phasePayload: RoomPhaseChangedPayload = {
          roomId: room.id,
          phase: state.room.phase as RoomPhaseChangedPayload['phase'],
          phaseVersion: state.phaseVersion,
          timers: state.timers,
        };
        io.to(room.id).emit('room:phase-changed', phasePayload);
        try {
          let roundState = getRoundSessionState(room.id);
          if (!roundState) {
            roundState = await ensureRoundSession(room.id);
          }
          emitRoundState(io, room.id, undefined, roundState);
        } catch (roundError) {
          handleSocketError(socket, ack, roundError, 'round_start_failed');
          return;
        }
        try {
          const gameState = await startGameSession(room.id);
          const payloadState: GameStatePayload = {
            roomId: room.id,
            state: gameState,
          };
          io.to(room.id).emit('game:state', payloadState);
        } catch (error) {
          handleSocketError(socket, ack, error, 'game_start_failed');
          return;
        }
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'start_failed');
      }
    });

    socket.on('room:list', async (_payload, ack) => {
      try {
        const rooms = await listRooms();
        sendAck(ack, { rooms });
      } catch (err) {
        handleSocketError(socket, ack, err, 'list_failed');
      }
    });

    socket.on('room:config:update', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const room = await updateRoomConfig({
          roomId: payload.roomId,
          patch: payload.patch,
          userId,
        });
        const state = await emitRoomState(io, room.id);
        if (!state.room.config) {
          throw Object.assign(new Error('config_unavailable'), {
            code: 'config_unavailable',
          });
        }
        const isPrivate = Boolean(
          typeof state.room.isPrivate === 'boolean'
            ? state.room.isPrivate
            : state.room.config?.privacy === 'PRIVATE',
        );
        const passwordChanged = Boolean(
          payload?.patch &&
            Object.prototype.hasOwnProperty.call(payload.patch, 'password'),
        );
        const configPayload: RoomConfigChangedPayload = {
          roomId: room.id,
          config: state.room.config as RoomConfigChangedPayload['config'],
          isPrivate,
          passwordChanged,
        };
        io.to(room.id).emit('room:config-changed', configPayload);
        sendAck(ack, configPayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'config_update_failed');
      }
    });

    socket.on('answer:submit', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { submission, automation } = submitRoundAnswer(
          payload.roomId,
          payload,
        );
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:answer-submitted', submission);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, submission);
      } catch (err) {
        handleSocketError(socket, ack, err, 'answer_submit_failed');
      }
    });

    socket.on('vote:submit', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { update, automation } = submitRoundVote(payload.roomId, payload);
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:votes-updated', update);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, update);
      } catch (err) {
        handleSocketError(socket, ack, err, 'vote_submit_failed');
      }
    });

    socket.on('round:appeal', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { submission, automation } = submitRoundAppeal(
          payload.roomId,
          payload,
        );
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:appeal-submitted', submission);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, submission);
      } catch (err) {
        handleSocketError(socket, ack, err, 'appeal_submit_failed');
      }
    });

    socket.on('round:appeal:resolve', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { update, automation } = resolveRoundAppeal(
          payload.roomId,
          payload,
        );
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:appeal-updated', update);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, update);
      } catch (err) {
        handleSocketError(socket, ack, err, 'appeal_resolve_failed');
      }
    });

    socket.on('round:appeal:comment', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.authorId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { payload: discussionPayload, automation } = addRoundAppealComment(
          payload.roomId,
          payload,
        );
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:appeal-commented', discussionPayload);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, discussionPayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'appeal_comment_failed');
      }
    });

    socket.on('round:appeal:vote', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.voterId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { payload: votePayload, automation } = addRoundAppealVote(
          payload.roomId,
          payload,
        );
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:appeal-voted', votePayload);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, votePayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'appeal_vote_failed');
      }
    });

    socket.on('round:appeal:advance', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        await assertPlayerMembership(payload.roomId, userId, payload.actorId);
        const state = getRoundSessionState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        if (state.roundId !== payload.roundId) {
          throw Object.assign(new Error('round_mismatch'), {
            statusCode: 409,
            code: 'round_mismatch',
          });
        }
        const { payload: stagePayload, automation } = advanceRoundAppealStage(
          payload.roomId,
          payload,
        );
        emitRoundState(io, payload.roomId);
        io.to(payload.roomId).emit('round:appeal-stage', stagePayload);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, stagePayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'appeal_advance_failed');
      }
    });

    socket.on('round:phase:advance', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        const result = advanceRoundPhaseSession(payload.roomId, payload);
        try {
          await publishRoundPhaseAdvance(
            payload.roomId,
            result,
            payload.reason ?? null,
          );
        } catch (persistError) {
          handleSocketError(socket, ack, persistError, 'round_persist_failed');
          return;
        }
        sendAck(ack, result.phase);
      } catch (err) {
        handleSocketError(socket, ack, err, 'round_phase_advance_failed');
      }
    });

    socket.on('round:sync', async (payload, ack) => {
      try {
        let state = getRoundSessionState(payload.roomId);
        if (!state) {
          state = await ensureRoundSession(payload.roomId);
          emitRoundState(io, payload.roomId, undefined, state);
        } else {
          emitRoundState(io, payload.roomId, socket, state);
        }
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'round_sync_failed');
      }
    });

    socket.on('game:startRound', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        const result = await startGameFlowRound(payload.roomId, payload.config);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_start_round_failed');
      }
    });

    socket.on('game:endRound', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        const result = endGameFlowRound(payload.roomId);
        const response: GameRoundResultsEventPayload =
          'roundScoreboard' in result
            ? result
            : {
                roomId: result.roomId,
                round: result.round,
                scoreboard: result.scoreboard,
                roundScoreboard: result.round.scores ?? [],
              };
        sendAck(ack, response);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_end_round_failed');
      }
    });

    socket.on('game:nextRound', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        const result = await nextGameFlowRound(payload.roomId, payload.config);
        const typedAck = ack as
          | SocketAck<GameRoundLifecycleEventPayload | null>
          | undefined;
        sendAck(typedAck, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_next_round_failed');
      }
    });

    socket.on('game:submitAnswer', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        const result = submitGameFlowAnswer(
          payload.roomId,
          payload.playerId,
          payload.text,
        );
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_submit_answer_failed');
      }
    });

    socket.on('game:submitRating', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(
          payload.roomId,
          userId,
          payload.reviewerId,
        );
        const result = submitGameFlowRating(payload);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_submit_rating_failed');
      }
    });

    socket.on('game:finalize', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);

        const commitPayload = commitGameFlowFinalResults(payload.roomId);
        const { state } = await syncGameFlowState(payload.roomId);
        const finalResults = state.finalResults;

        if (!finalResults) {
          throw Object.assign(new Error('final_results_unavailable'), {
            statusCode: 400,
            code: 'final_results_unavailable',
          });
        }

        await commitFinalScoreboard(
          payload.roomId,
          finalResults.scoreboard,
          commitPayload.committedAt,
        );
        await emitRoomState(io, payload.roomId);

        const typedAck = ack as SocketAck<GameStatsCommittedPayload> | undefined;
        sendAck(typedAck, commitPayload);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_finalize_failed');
      }
    });

    socket.on('game:appeal', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        const updatedPayload = {
          ...payload,
          updatedBy: payload.updatedBy ?? userId,
        };
        const result = applyGameFlowAppeal(updatedPayload);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_appeal_failed');
      }
    });

    socket.on('game:appeal:start', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.playerId);
        
        // Ensure we have a round session for the current round
        const roomState = await getRoomState(payload.roomId);
        if (!roomState) {
          throw Object.assign(new Error('room_not_found'), {
            statusCode: 404,
            code: 'room_not_found',
          });
        }
        let roundState = await ensureRoundSession(roomState.room.id);

        if (
          roundState.phase !== 'SCORING' &&
          roundState.phase !== 'COMPLETE'
        ) {
          const transitions: RoundState['phase'][] = [];
          if (roundState.phase === 'COLLECTING') {
            transitions.push('REVIEW');
          }
          transitions.push('SCORING');

          for (const targetPhase of transitions) {
            try {
              advanceRoundPhaseSession(payload.roomId, {
                roomId: payload.roomId,
                roundId: roundState.roundId,
                targetPhase,
                force: true,
                reason: 'appeal_auto_sync',
              });
            } catch {
              break;
            }

            const refreshedState = getRoundSessionState(payload.roomId);
            if (refreshedState && refreshedState.roundId === roundState.roundId) {
              roundState = refreshedState;
            }

            if (
              roundState.phase === 'SCORING' ||
              roundState.phase === 'COMPLETE'
            ) {
              break;
            }
          }
        }

        if (
          roundState.phase !== 'SCORING' &&
          roundState.phase !== 'COMPLETE'
        ) {
          throw Object.assign(new Error('round_not_ready_for_appeal'), {
            statusCode: 409,
            code: 'round_not_ready_for_appeal',
          });
        }

        const { state: flowState } = await syncGameFlowState(payload.roomId);
        const targetRound =
          flowState.currentRound &&
          flowState.currentRound.roundNumber === payload.roundNumber
            ? flowState.currentRound
            : flowState.completedRounds.find(
                (round) => round.roundNumber === payload.roundNumber,
              ) ?? null;

        if (!targetRound) {
          throw Object.assign(new Error('round_snapshot_missing'), {
            statusCode: 404,
            code: 'round_snapshot_missing',
          });
        }

        const answerSnapshot = targetRound.answers.find(
          (answer) => answer.id === payload.answerId,
        );

        if (!answerSnapshot) {
          throw Object.assign(new Error('answer_not_found'), {
            statusCode: 404,
            code: 'answer_not_found',
          });
        }

        const appealPayload = {
          roomId: payload.roomId,
          roundId: roundState.roundId,
          answerId: payload.answerId,
          ratingId: payload.ratingId ?? undefined,
          playerId: payload.playerId,
          tone: payload.tone,
          reason: payload.reason ?? null,
        };
        
        const { submission, automation } = submitRoundAppeal(
          payload.roomId,
          appealPayload,
          {
            answer: {
              id: answerSnapshot.id,
              authorId: answerSnapshot.playerId,
              text: answerSnapshot.text,
              submittedAt: answerSnapshot.submittedAt,
              autoGenerated: answerSnapshot.autoGenerated ?? false,
              isAnonymous: true,
            },
          },
        );
        
        const result = syncAppealSession({
          roomId: payload.roomId,
          roundNumber: payload.roundNumber,
          appeal: submission.appeal,
        });

        emitRoundState(io, payload.roomId);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_appeal_start_failed');
      }
    });

    socket.on('game:appeal:comment', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.authorId);
        
        const roundState = getRoundSessionState(payload.roomId);
        if (!roundState) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        
        const commentCommand = {
          roomId: payload.roomId,
          roundId: roundState.roundId,
          appealId: payload.appealId,
          authorId: payload.authorId,
          message: payload.message,
        };
        
        const { payload: discussionPayload, automation } = addRoundAppealComment(
          payload.roomId,
          commentCommand,
        );
        
        const result = syncAppealDiscussion({
          roomId: payload.roomId,
          roundNumber: payload.roundNumber,
          appealId: payload.appealId,
          message: discussionPayload.message,
        });

        emitRoundState(io, payload.roomId);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_appeal_comment_failed');
      }
    });

    socket.on('game:appeal:vote', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertPlayerMembership(payload.roomId, userId, payload.voterId);
        
        const roundState = getRoundSessionState(payload.roomId);
        if (!roundState) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        
        const voteCommand = {
          roomId: payload.roomId,
          roundId: roundState.roundId,
          appealId: payload.appealId,
          voterId: payload.voterId,
          choice: payload.choice,
        };
        
        const { payload: votePayload, automation } = addRoundAppealVote(
          payload.roomId,
          voteCommand,
        );
        
        const result = syncAppealVote({
          roomId: payload.roomId,
          roundNumber: payload.roundNumber,
          appealId: payload.appealId,
          vote: votePayload.vote,
          summary: votePayload.summary,
        });

        emitRoundState(io, payload.roomId);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_appeal_vote_failed');
      }
    });

    socket.on('game:appeal:advance', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        await assertPlayerMembership(payload.roomId, userId, payload.actorId);
        
        const roundState = getRoundSessionState(payload.roomId);
        if (!roundState) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        
        const advanceCommand = {
          roomId: payload.roomId,
          roundId: roundState.roundId,
          appealId: payload.appealId,
          actorId: payload.actorId,
          targetStage: payload.targetStage,
          deadlineSeconds: payload.deadlineSeconds,
        };
        
        const { payload: stagePayload, automation } = advanceRoundAppealStage(
          payload.roomId,
          advanceCommand,
        );
        
        const result = syncAppealStage({
          roomId: payload.roomId,
          roundNumber: payload.roundNumber,
          appealId: payload.appealId,
          stage: stagePayload.stage,
          discussionEndsAt: stagePayload.discussionEndsAt,
          votingEndsAt: stagePayload.votingEndsAt,
        });

        emitRoundState(io, payload.roomId);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_appeal_advance_failed');
      }
    });

    socket.on('game:appeal:resolve', async (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        await assertHostUser(payload.roomId, userId);
        await assertPlayerMembership(payload.roomId, userId, payload.actorId);
        
        const roundState = getRoundSessionState(payload.roomId);
        if (!roundState) {
          throw Object.assign(new Error('round_not_started'), {
            statusCode: 409,
            code: 'round_not_started',
          });
        }
        
        const resolvePayload = {
          roomId: payload.roomId,
          roundId: roundState.roundId,
          appealId: payload.appealId,
          playerId: payload.actorId,
          status: payload.status,
          finalJustice: payload.finalJustice,
          finalResponsibility: payload.finalResponsibility,
          finalScore: payload.finalScore ?? null,
          notes: payload.notes ?? null,
        };
        
        const { update, automation } = resolveRoundAppeal(
          payload.roomId,
          resolvePayload,
        );
        
        // Get updated round state and scoreboard
        const updatedRoundState = getRoundSessionState(payload.roomId);
        if (!updatedRoundState) {
          throw new Error('round_state_missing_after_resolve');
        }

        const initialSync = await syncGameFlowState(payload.roomId);
        let flowState = initialSync.state;
        let roundResults: GameRoundResultsEventPayload | null = null;

        if (
          payload.status === 'RESOLVED' &&
          update.appeal.ratingId
        ) {
          const targetRound =
            flowState.currentRound &&
            flowState.currentRound.roundNumber === payload.roundNumber
              ? flowState.currentRound
              : flowState.completedRounds.find(
                  (round) => round.roundNumber === payload.roundNumber,
                ) ?? null;

          const targetRating = targetRound?.ratings.find(
            (rating) => rating.id === update.appeal.ratingId,
          );

          const honestyValue =
            update.appeal.finalHonesty ?? targetRating?.honesty ?? null;
          const justiceValue =
            update.appeal.finalJustice ?? targetRating?.justice ?? null;
          const responsibilityValue =
            update.appeal.finalResponsibility ??
            targetRating?.responsibility ??
            null;

          if (
            honestyValue !== null &&
            justiceValue !== null &&
            responsibilityValue !== null
          ) {
            roundResults = applyGameFlowAppeal({
              roomId: payload.roomId,
              roundNumber: payload.roundNumber,
              ratingId: update.appeal.ratingId,
              honesty: honestyValue,
              justice: justiceValue,
              responsibility: responsibilityValue,
              updatedBy: payload.actorId,
              reason: update.appeal.resolutionNotes ?? undefined,
            });

            const refreshed = await syncGameFlowState(payload.roomId);
            flowState = refreshed.state;
          }
        }

        const activeRound =
          flowState.currentRound &&
          flowState.currentRound.roundNumber === payload.roundNumber
            ? flowState.currentRound
            : flowState.completedRounds.find(
                (round) => round.roundNumber === payload.roundNumber,
              ) ?? null;

        const scoreboardPayload =
          roundResults?.scoreboard ?? flowState.scoreboard ?? [];
        const roundScoreboard =
          roundResults?.roundScoreboard ?? activeRound?.scores ?? [];

        const result = syncAppealResolved({
          roomId: payload.roomId,
          roundNumber: payload.roundNumber,
          appeal: update.appeal,
          scoreboard: scoreboardPayload,
          roundScoreboard,
        });

        emitRoundState(io, payload.roomId);
        emitAutomationSnapshots(io, payload.roomId, automation);
        sendAck(ack, result);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_appeal_resolve_failed');
      }
    });

    socket.on('game:syncFlow', async (payload, ack) => {
      try {
        const state = await syncGameFlowState(payload.roomId);
        sendAck(ack, state);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_sync_flow_failed');
      }
    });

    socket.on('game:submit-choice', (payload, ack) => {
      try {
        const userId = requireUserId(socket);
        const state = submitChoiceForRoom(
          payload.roomId,
          userId,
          payload.choiceId,
        );
        const payloadState: GameStatePayload = {
          roomId: payload.roomId,
          state,
        };
        io.to(payload.roomId).emit('game:state', payloadState);
        sendAck(ack, payloadState);
      } catch (err) {
        handleSocketError(socket, ack, err, 'submit_choice_failed');
      }
    });

    socket.on('game:sync', (payload, ack) => {
      try {
        const state = getGameState(payload.roomId);
        if (!state) {
          throw Object.assign(new Error('game_not_started'), {
            statusCode: 404,
            code: 'game_not_started',
          });
        }
        const payloadState: GameStatePayload = {
          roomId: payload.roomId,
          state,
        };
        sendAck(ack, payloadState);
      } catch (err) {
        handleSocketError(socket, ack, err, 'game_sync_failed');
      }
    });

    socket.on('sync:request', async (payload, ack) => {
      try {
        const roomState = await emitRoomState(io, payload.roomId);
        const roundState = emitRoundState(io, payload.roomId);
        const gameState = emitGameState(io, payload.roomId);
        const bundle = await buildSyncBundle(payload.roomId, {
          room: roomState,
          round: roundState ?? undefined,
          game: gameState ?? undefined,
        });
        if (bundle.timeline) {
          socket.emit('room:timeline', bundle.timeline);
        }
        sendAck(ack, bundle);
      } catch (err) {
        handleSocketError(socket, ack, err, 'sync_failed');
      }
    });
  });
}

async function emitRoomState(
  io: TypedServer,
  roomId: string,
): Promise<RoomStatePayload> {
  const state = await getRoomState(roomId);
  if (!state) {
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }
  io.to(roomId).emit('room:state', state);
  io.to(roomId).emit('room:timeline', state.timeline ?? []);
  return state;
}

function emitGameState(
  io: TypedServer,
  roomId: string,
): GameStatePayload | null {
  if (!hasGameSession(roomId)) {
    return null;
  }
  const gameState = getGameState(roomId);
  if (!gameState) {
    return null;
  }

  const payload: GameStatePayload = {
    roomId,
    state: gameState,
  };
  io.to(roomId).emit('game:state', payload);
  return payload;
}

function emitRoundState(
  io: TypedServer,
  roomId: string,
  target?: TypedSocket,
  provided?: RoundState,
): RoundState | null {
  const state = provided ?? getRoundSessionState(roomId);
  if (!state) {
    return null;
  }

  const assignments = buildAssignmentsPayloadFromState(state);

  if (target) {
    target.emit('round:state', state);
    if (assignments) {
      target.emit('round:assignments', assignments);
    }
  } else {
    io.to(roomId).emit('round:state', state);
    if (assignments) {
      io.to(roomId).emit('round:assignments', assignments);
    }
  }

  return state;
}

async function requireRoomState(roomId: string): Promise<RoomStatePayload> {
  const state = await getRoomState(roomId);
  if (!state) {
    throw Object.assign(new Error('room_not_found'), {
      statusCode: 404,
      code: 'room_not_found',
    });
  }
  return state;
}

async function assertPlayerMembership(
  roomId: string,
  userId: string,
  playerId: string,
): Promise<void> {
  const state = await requireRoomState(roomId);
  const player = state.room.players.find((item) => item.userId === userId);
  if (!player) {
    throw Object.assign(new Error('player_not_in_room'), {
      statusCode: 403,
      code: 'player_not_in_room',
    });
  }

  if (player.id !== playerId) {
    throw Object.assign(new Error('player_mismatch'), {
      statusCode: 403,
      code: 'player_mismatch',
    });
  }

  if (player.status === 'LEFT') {
    throw Object.assign(new Error('player_inactive'), {
      statusCode: 409,
      code: 'player_inactive',
    });
  }
}

async function assertHostUser(roomId: string, userId: string): Promise<void> {
  const state = await requireRoomState(roomId);
  if (state.room.hostId !== userId) {
    throw Object.assign(new Error('forbidden'), {
      statusCode: 403,
      code: 'forbidden',
    });
  }
}

function sendAck<T>(ack: SocketAck<T> | undefined, data: T) {
  ack?.({ ok: true, data });
}

function sendAckVoid<T>(ack: SocketAck<T> | undefined) {
  ack?.({ ok: true, data: undefined as T });
}

function mapError(err: unknown, fallbackCode: string): SocketErrorPayload {
  if (!err || typeof err !== 'object') {
    return { code: fallbackCode, message: 'unknown_error' };
  }

  const anyError = err as {
    message?: string;
    code?: string;
    statusCode?: number;
  };
  const code = anyError.code ?? fallbackCode;
  let message = anyError.message ?? fallbackCode;
  if (anyError.statusCode === 404 && !anyError.message) {
    message = 'not_found';
  }
  return {
    code,
    message,
  };
}

function handleSocketError(
  socket: TypedSocket,
  ack: SocketAck<any> | undefined,
  err: unknown,
  fallbackCode: string,
) {
  const payload = mapError(err, fallbackCode);
  ack?.({ ok: false, error: payload });
  socket.emit('error', payload);
}

function unsupportedOperationError(code: string): Error {
  return Object.assign(new Error(code), { statusCode: 501, code });
}

type SyncBundleOverrides = {
  room?: RoomStatePayload;
  round?: RoundState | undefined;
  game?: GameStatePayload | undefined;
  roundAssignments?: RoundAssignmentsPayload | undefined;
};

async function buildSyncBundle(
  roomId: string,
  overrides: SyncBundleOverrides = {},
): Promise<SyncBundlePayload> {
  const room = overrides.room ?? (await requireRoomState(roomId));
  const roundState =
    overrides.round ?? getRoundSessionState(roomId) ?? undefined;
  const roundAssignments =
    overrides.roundAssignments !== undefined
      ? overrides.roundAssignments
      : roundState
        ? buildAssignmentsPayloadFromState(roundState)
        : getRoundAssignmentsPayload(roomId);

  const gamePayload =
    overrides.game !== undefined
      ? overrides.game
      : (() => {
          const currentGame = getGameState(roomId);
          return currentGame ? { roomId, state: currentGame } : undefined;
        })();

  const timelineFromManager = roomManager.getTimeline(roomId);
  const timelinePayload: RoomTimelineEvent[] =
    timelineFromManager.length > 0
      ? timelineFromManager
      : (room.timeline ?? []);
  const pendingTimers = mapPendingTimers(roomId);
  const automation = getPendingAutomation(roomId);

  const bundle: SyncBundlePayload = {
    room,
    pendingTimers,
  };

  if (roundState) {
    bundle.round = roundState;
  }

  if (roundAssignments) {
    bundle.roundAssignments = roundAssignments;
  }

  if (gamePayload) {
    bundle.game = gamePayload;
  }

  if (timelinePayload.length > 0) {
    bundle.timeline = timelinePayload;
  }

  if (automation.length > 0) {
    bundle.automation = automation;
  }

  return bundle;
}

function mapPendingTimers(roomId: string): RoomTimerInfo[] {
  const timers = roomManager.getTimers(roomId) as Array<{
    startedAt: number;
    expiresAt: number;
  }>;
  if (!timers || timers.length === 0) {
    return [];
  }

  const now = Date.now();
  return timers.map((entry) => ({
    startedAt: new Date(entry.startedAt).toISOString(),
    expiresAt: new Date(entry.expiresAt).toISOString(),
    remainingMs: Math.max(0, entry.expiresAt - now),
  }));
}

function emitAutomationSnapshots(
  io: TypedServer,
  roomId: string,
  snapshots: RoundAutomationSnapshot[],
): void {
  if (!snapshots || snapshots.length === 0) {
    return;
  }

  snapshots.forEach((snapshot) => {
    if (snapshot.botAnswer) {
      io.to(roomId).emit('round:answer-submitted', snapshot.botAnswer);
    }
    if (snapshot.botVote) {
      io.to(roomId).emit('round:votes-updated', snapshot.botVote);
    }
  });
}

function applySocketIdentity(
  socket: TypedSocket,
  claims: AccessTokenClaims,
  sessionId: string | null,
): void {
  socket.data = socket.data ?? {};
  socket.data.userId = claims.userId;
  socket.data.email = claims.email;
  socket.data.sessionId = sessionId;
  socket.data.roles = Array.isArray(claims.roles) ? claims.roles : [];
}

function resolveSocketToken(socket: TypedSocket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.trim().length > 0) {
    return authToken;
  }

  const authorization = normalizeHeaderValue(
    socket.handshake.headers?.authorization,
  );
  const cookie = normalizeHeaderValue(socket.handshake.headers?.cookie);

  return extractAccessTokenFromHeaders({ authorization, cookie });
}

function normalizeHeaderValue(value?: string | string[]): string | undefined {
  if (!value) {
    return undefined;
  }
  if (Array.isArray(value)) {
    return value.find(
      (item) => typeof item === 'string' && item.trim().length > 0,
    );
  }
  return value;
}

function requireUserId(socket: TypedSocket): string {
  const userId = socket.data?.userId;
  if (!userId) {
    throw Object.assign(new Error('unauthorized'), {
      statusCode: 401,
      code: 'unauthorized',
    });
  }
  return userId;
}

function resolveOptionalHostUserId(socket: TypedSocket): string | null {
  const { userId } = socket.data ?? {};
  // Allow room creation with just userId (legacy auth or JWT auth)
  // Email is not required for creating a room
  if (!userId) {
    return null;
  }
  return userId;
}

function hydrateSocketIdentity(socket: TypedSocket) {
  if (socket.data?.userId) {
    return;
  }

  const token = resolveSocketToken(socket);
  if (!token) {
    const legacyUserId = resolveLegacyUserId(socket);
    if (legacyUserId) {
      socket.data = socket.data ?? {};
      socket.data.userId = legacyUserId;
    }
    return;
  }

  try {
    const claims = verifyAccessToken(token);
    applySocketIdentity(socket, claims, claims.sessionId ?? null);
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[socket] failed to hydrate identity', error);
    }
  }
}

function resolveLegacyUserId(socket: TypedSocket): string | null {
  const authUserId = socket.handshake.auth?.userId;
  if (typeof authUserId === 'string' && authUserId.trim().length > 0) {
    return authUserId;
  }

  const queryUserId = socket.handshake.query?.userId;
  if (typeof queryUserId === 'string' && queryUserId.trim().length > 0) {
    return queryUserId;
  }

  return null;
}
