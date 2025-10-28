import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'next-i18next';
import type { RoomConfigChangedPayload, RoomStatePayload, RoomTimelineEvent } from '@fairpath/shared';
import socketClient from './socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError;

function isRoomStateAck(ack: SocketAck<unknown>): ack is SocketAckSuccess<RoomStatePayload> {
  return ack.ok === true;
}

export function useRoomState(roomId?: string | null) {
  const { t } = useTranslation('common');
  const [state, setState] = useState<RoomStatePayload | null>(null);
  const [timeline, setTimeline] = useState<RoomTimelineEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRoomId = useRef<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      activeRoomId.current = null;
      setState(null);
      setTimeline([]);
      return () => {};
    }

    activeRoomId.current = roomId;
    setLoading(true);
    setError(null);

    const handleState = (payload: RoomStatePayload) => {
      if (payload.room.id !== activeRoomId.current) {
        return;
      }
      setState(payload);
      setTimeline(payload.timeline ?? []);
      setLoading(false);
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
              ...payload.config
            }
          }
        };
      });
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (payload.code === 'room_not_found') {
        setError(payload.message ?? t('rooms.errors.notFound'));
        setLoading(false);
      }
    };

    socketClient.on('room:state', handleState);
    socketClient.on('room:config-changed', handleConfigChanged);
    socketClient.on('error', handleError);

    socketClient.emit('room:join', { roomId }, (ack: SocketAck<RoomStatePayload>) => {
      if (isRoomStateAck(ack)) {
        handleState(ack.data);
        return;
      }
      setLoading(false);
      setError(ack.error?.message ?? t('rooms.errors.joinFailed'));
    });

    socketClient.emit('sync:request', { roomId }, (ack: SocketAck<RoomStatePayload>) => {
      if (isRoomStateAck(ack)) {
        handleState(ack.data);
      }
    });

    return () => {
      socketClient.off('room:state', handleState);
      socketClient.off('room:config-changed', handleConfigChanged);
      socketClient.off('error', handleError);
      socketClient.emit('room:leave', { roomId }, () => {});
    };
  }, [roomId, t]);

  const timelineDerived = useMemo(() => timeline.slice().reverse(), [timeline]);

  return {
    state,
    timeline,
    reversedTimeline: timelineDerived,
    loading,
    error
  } as const;
}
