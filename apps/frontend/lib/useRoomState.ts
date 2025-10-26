import { useEffect, useMemo, useRef, useState } from 'react';
import type { RoomStatePayload, RoomTimelineEvent } from '@fairpath/shared';
import socketClient from './socket';

type SocketAckSuccess<T> = { ok: true; data: T };
type SocketAckError = { ok: false; error: { code: string; message?: string } };
type SocketAck<T> = SocketAckSuccess<T> | SocketAckError;

function isRoomStateAck(ack: SocketAck<unknown>): ack is SocketAckSuccess<RoomStatePayload> {
  return ack.ok === true;
}

export function useRoomState(roomId?: string | null) {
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

    const handleError = (payload: { code: string; message?: string }) => {
      if (payload.code === 'room_not_found') {
        setError('Комната не найдена');
        setLoading(false);
      }
    };

    socketClient.on('room:state', handleState);
    socketClient.on('error', handleError);

    socketClient.emit('room:join', { roomId }, (ack: SocketAck<RoomStatePayload>) => {
      if (isRoomStateAck(ack)) {
        handleState(ack.data);
        return;
      }
      setLoading(false);
      setError(ack.error?.message ?? 'Не удалось подключиться к комнате');
    });

    socketClient.emit('sync:request', { roomId }, (ack: SocketAck<RoomStatePayload>) => {
      if (isRoomStateAck(ack)) {
        handleState(ack.data);
      }
    });

    return () => {
      socketClient.off('room:state', handleState);
      socketClient.off('error', handleError);
      socketClient.emit('room:leave', { roomId }, () => {});
    };
  }, [roomId]);

  const timelineDerived = useMemo(() => timeline.slice().reverse(), [timeline]);

  return {
    state,
    timeline,
    reversedTimeline: timelineDerived,
    loading,
    error
  } as const;
}

export function useRoomTimeline(roomId?: string | null) {
  const { timeline, reversedTimeline, loading, error } = useRoomState(roomId);
  return useMemo(
    () => ({
      timeline,
      reversedTimeline,
      loading,
      error
    }),
    [timeline, reversedTimeline, loading, error]
  );
}
