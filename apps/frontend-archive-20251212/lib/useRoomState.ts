import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

type JoinAttemptResult = { ok: boolean; code?: string; message?: string };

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
  const [passwordPrompt, setPasswordPrompt] = useState<{
    required: boolean;
    error: string | null;
  }>({ required: false, error: null });
  const [authRequired, setAuthRequired] = useState(false);
  const activeRoomId = useRef<string | null>(null);
  const joinCredentialsRef = useRef<{ password: string | null }>({
    password: null,
  });
  const attemptJoinRef = useRef<
    (override?: { password?: string | null }) => Promise<JoinAttemptResult>
  >(() => Promise.resolve({ ok: false, code: 'noop' }));

  useEffect(() => {
    if (!roomId) {
      activeRoomId.current = null;
      joinCredentialsRef.current.password = null;
      setState(null);
      setTimeline([]);
      setDeletion(null);
      setPasswordPrompt({ required: false, error: null });
      setAuthRequired(false);
      setLoading(false);
      setError(null);
      return () => {};
    }

    activeRoomId.current = roomId;
    joinCredentialsRef.current.password = null;
    setLoading(true);
    setError(null);
    setDeletion(null);
    setPasswordPrompt({ required: false, error: null });
    setAuthRequired(false);
    disableSkipRoomLeave();

    let hasAccessToken = false;
    if (typeof window !== 'undefined') {
      try {
        hasAccessToken = Boolean(window.localStorage.getItem('accessToken'));
      } catch {
        hasAccessToken = false;
      }
    }

    if (!hasAccessToken) {
      const message = t('rooms.errors.authRequiredJoin');
      setLoading(false);
      setAuthRequired(true);
      setError(message);
      attemptJoinRef.current = () =>
        Promise.resolve({
          ok: false,
          code: 'auth_required',
          message,
        });
      return () => {
        attemptJoinRef.current = () =>
          Promise.resolve({ ok: false, code: 'cancelled' });
      };
    }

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
      setError(null);
      setPasswordPrompt({ required: false, error: null });
      setAuthRequired(false);
    };

    const handleConfigChanged = (payload: RoomConfigChangedPayload) => {
      if (payload.roomId !== activeRoomId.current) {
        return;
      }

      let shouldResetJoinCredentials = Boolean(payload.passwordChanged);

      setState((prev) => {
        if (!prev) {
          return prev;
        }
        const nextConfig = {
          ...(prev.room.config ?? {}),
          ...payload.config,
        };
        const nextPrivacy =
          typeof nextConfig.privacy === 'string'
            ? nextConfig.privacy
            : prev.room.config?.privacy;
        const prevPrivacy = prev.room.config?.privacy;
        const privacyChanged =
          typeof prevPrivacy === 'string' &&
          typeof nextPrivacy === 'string' &&
          prevPrivacy !== nextPrivacy;
        const nextIsPrivate =
          typeof payload.isPrivate === 'boolean'
            ? payload.isPrivate
            : nextPrivacy === 'PRIVATE';
        const isPrivateChanged = Boolean(prev.room.isPrivate) !== nextIsPrivate;

        if (privacyChanged || isPrivateChanged) {
          shouldResetJoinCredentials = true;
        }

        return {
          ...prev,
          room: {
            ...prev.room,
            isPrivate: nextIsPrivate,
            config: nextConfig,
          },
        };
      });

      if (shouldResetJoinCredentials) {
        joinCredentialsRef.current.password = null;
        setPasswordPrompt({ required: false, error: null });
      }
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
        setAuthRequired(false);
    };

    const handleError = (payload: { code: string; message?: string }) => {
      if (payload.code === 'room_not_found') {
        setError(payload.message ?? t('rooms.errors.notFound'));
        setLoading(false);
      }
    };

    const requestSync = (targetRoomId: string) => {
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

    const attemptJoin = (
      override?: { password?: string | null },
    ): Promise<JoinAttemptResult> => {
      const targetRoomId = activeRoomId.current;
      if (!targetRoomId) {
        return Promise.resolve({ ok: false, code: 'room_not_found' });
      }

      const passwordValue =
        override?.password ?? joinCredentialsRef.current.password ?? null;
      const trimmed =
        typeof passwordValue === 'string' ? passwordValue.trim() : '';
      const payloadPassword = trimmed.length > 0 ? trimmed : undefined;

      return new Promise((resolve) => {
        socketClient.emit(
          'room:join',
          { roomId: targetRoomId, password: payloadPassword },
          (ack: SocketAck<RoomStatePayload>) => {
            if (ack && isRoomStateAck(ack)) {
              joinCredentialsRef.current.password =
                trimmed.length > 0 ? trimmed : null;
              setPasswordPrompt({ required: false, error: null });
              applyRoomState(ack.data as RoomStatePayload | SyncBundlePayload);
              requestSync(targetRoomId);
              resolve({ ok: true });
              return;
            }

            const joinError = ack?.error;
            if (
              joinError?.code === 'password_required' ||
              joinError?.code === 'invalid_password'
            ) {
              const message =
                joinError.code === 'invalid_password'
                  ? t('rooms.errors.invalidPassword')
                  : t('rooms.errors.passwordRequired');
              setPasswordPrompt({ required: true, error: message });
              setLoading(false);
              resolve({ ok: false, code: joinError.code, message });
              return;
            }

            if (joinError?.code === 'unauthorized') {
              const message = t('rooms.errors.authRequiredJoin');
              setAuthRequired(true);
              setLoading(false);
              setError(message);
              resolve({ ok: false, code: 'unauthorized', message });
              return;
            }

            const message = resolveJoinErrorMessage(joinError);
            setLoading(false);
            setError(message);
            resolve({
              ok: false,
              code: joinError?.code,
              message,
            });
          },
        );
      });
    };

    attemptJoinRef.current = attemptJoin;

    socketClient.on('room:state', applyRoomState);
    socketClient.on('room:config-changed', handleConfigChanged);
    socketClient.on('room:deleted', handleDeleted);
    socketClient.on('error', handleError);

    const handleReconnect = () => {
      void attemptJoin();
    };

    void attemptJoin();
    socketClient.on('connect', handleReconnect);

    return () => {
      socketClient.off('room:state', applyRoomState);
      socketClient.off('room:config-changed', handleConfigChanged);
      socketClient.off('room:deleted', handleDeleted);
      socketClient.off('error', handleError);
      socketClient.off('connect', handleReconnect);
      attemptJoinRef.current = () =>
        Promise.resolve({ ok: false, code: 'cancelled' });
      if (!isSkipRoomLeaveEnabled()) {
        socketClient.emit('room:leave', { roomId }, () => {});
      }
    };
  }, [roomId, t]);

  const timelineDerived = useMemo(() => timeline.slice().reverse(), [timeline]);

  const submitPassword = useCallback(
    async (password: string): Promise<JoinAttemptResult> => {
      const trimmed = typeof password === 'string' ? password.trim() : '';
      joinCredentialsRef.current.password =
        trimmed.length > 0 ? trimmed : null;
      setLoading(true);
      setError(null);
      setPasswordPrompt({ required: false, error: null });
      return attemptJoinRef.current({
        password: trimmed.length > 0 ? trimmed : null,
      });
    },
    [],
  );

  return {
    state,
    timeline,
    reversedTimeline: timelineDerived,
    loading,
    error,
    deletion,
    deleted: Boolean(deletion),
    authRequired,
    passwordPrompt,
    submitPassword,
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
