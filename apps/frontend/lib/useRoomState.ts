import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type {
  RoomConfigChangedPayload,
  RoomDeletedPayload,
  RoomStatePayload,
  RoomTimelineEvent,
  SyncBundlePayload,
} from '@fairpath/shared';
import socketClient from './socket';
import { disableSkipRoomLeave, isSkipRoomLeaveEnabled } from './sessionFlags';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError | undefined;

function isRoomStateAck(
  ack: SocketAck<unknown>,
): ack is SocketAckSuccess<RoomStatePayload> {
  return Boolean(ack && ack.ok === true);
}

export function useRoomState(roomId?: string | null) {
  const { t } = useTranslation('common');
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [timeline, setTimeline] = useState<RoomTimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletion, setDeletion] = useState<RoomDeletedPayload | null>(null);
  const activeRoomId = useRef<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      activeRoomId.current = null;
      setState(null);
      setTimeline([]);
      setDeletion(null);
      return () => {};
    }

    activeRoomId.current = roomId;
    setLoading(true);
    setError(null);
    setDeletion(null);
    disableSkipRoomLeave();

    const resolveJoinErrorMessage = (error?: {
      code?: string;
      message?: string;
    }) => {
      if (!error) {
        return t('rooms.errors.joinFailed');
      }

      const candidates = [error.message, error.code].filter(
        (value): value is string => Boolean(value),
      );
      for (const key of candidates) {
        const translation = t(`rooms.errors.${key}`);
        if (translation !== `rooms.errors.${key}`) {
          return translation;
        }
      }

      return error.message ?? t('rooms.errors.joinFailed');
    };

    const applyRoomState = (payload: RoomStatePayload | SyncBundlePayload) => {
      const normalized = normalizeRoomStatePayload(payload);
      if (normalized.state.room.id !== activeRoomId.current) {
        return;
      }
      setState(normalized.state);
      setTimeline(normalized.timeline);
      setLoading(false);
      setDeletion(null);
    };

    const handleConfigChanged = (payload: RoomConfigChangedPayload) => {
      if (payload.roomId !== activeRoomId.current) {
        return;
      }
      setState((prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          room: {
            ...prev.room,
            config: {
              ...(prev.room.config ?? {}),
              ...payload.config,
            },
          },
        };
      });
    };

    const handleDeleted = (payload: RoomDeletedPayload) => {
      if (payload.roomId !== activeRoomId.current) {
        return;
      }
      setDeletion(payload);
      setState(null);
      setTimeline([]);
      setLoading(false);
      setError(t('rooms.alerts.deleted'));
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (payload.code === 'room_not_found') {
        setError(payload.message ?? t('rooms.errors.notFound'));
        setLoading(false);
      }
    };

    socketClient.on('room:state', applyRoomState);
    socketClient.on('room:config-changed', handleConfigChanged);
    socketClient.on('room:deleted', handleDeleted);
    socketClient.on('error', handleError);

    const attemptJoin = () => {
      const targetRoomId = activeRoomId.current;
      if (!targetRoomId) {
        return;
      }

      socketClient.emit(
        'room:join',
        { roomId: targetRoomId },
        (ack: SocketAck<RoomStatePayload>) => {
          if (ack && isRoomStateAck(ack)) {
            applyRoomState(ack.data as RoomStatePayload | SyncBundlePayload);
            return;
          }
          setLoading(false);
          setError(resolveJoinErrorMessage(ack?.error));
        },
      );

      socketClient.emit(
        'sync:request',
        { roomId: targetRoomId },
        (ack: SocketAck<SyncBundlePayload>) => {
          if (ack && isRoomStateAck(ack)) {
            applyRoomState(ack.data as RoomStatePayload | SyncBundlePayload);
          }
        },
      );
    };

    attemptJoin();
    socketClient.on('connect', attemptJoin);

    return () => {
      socketClient.off('room:state', applyRoomState);
      socketClient.off('room:config-changed', handleConfigChanged);
      socketClient.off('room:deleted', handleDeleted);
      socketClient.off('error', handleError);
      socketClient.off('connect', attemptJoin);
      if (!isSkipRoomLeaveEnabled()) {
        socketClient.emit('room:leave', { roomId }, () => {});
      }
    };
  }, [roomId, t]);

  const timelineDerived = useMemo(() => timeline.slice().reverse(), [timeline]);

  return {
    state,
    timeline,
    reversedTimeline: timelineDerived,
    loading,
    error,
    deletion,
    deleted: Boolean(deletion),
  } as const;
}

export function normalizeRoomStatePayload(
  payload: RoomStatePayload | SyncBundlePayload,
) {
  if (
    payload &&
    typeof payload === 'object' &&
    'room' in payload &&
    payload.room &&
    'room' in (payload as SyncBundlePayload).room
  ) {
    const bundle = payload as SyncBundlePayload;
    const roomState = bundle.room;
    const timeline = bundle.timeline ?? roomState.timeline ?? [];
    return { state: roomState, timeline };
  }

  const roomState = payload as RoomStatePayload;
  return {
    state: roomState,
    timeline: roomState.timeline ?? [],
  };
}
