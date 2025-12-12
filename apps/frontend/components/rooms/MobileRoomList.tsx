import { useState, type FormEvent, useMemo } from 'react';
import clsx from 'clsx';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Spinner } from '../ui/Spinner';
import { RoomCard, RoomListItem, type RoomInfo } from './RoomCard';

export interface MobileRoomListProps {
  rooms: RoomInfo[];
  onJoinRoom: (roomId: string) => void;
  onJoinByCode: (code: string) => void;
  onCreateRoom: () => void;
  isLoading?: boolean;
  isJoining?: boolean;
  error?: string | null;
  className?: string;
}

type ViewMode = 'cards' | 'list';
type FilterStatus = 'all' | 'waiting' | 'playing';

export function MobileRoomList({
  rooms,
  onJoinRoom,
  onJoinByCode,
  onCreateRoom,
  isLoading = false,
  isJoining = false,
  error,
  className,
}: MobileRoomListProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Filter rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      // Status filter
      if (filterStatus !== 'all' && room.status !== filterStatus) {
        return false;
      }
      
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          room.name.toLowerCase().includes(query) ||
          room.code.toLowerCase().includes(query) ||
          room.hostName.toLowerCase().includes(query)
        );
      }
      
      return true;
    });
  }, [rooms, filterStatus, searchQuery]);

  const handleJoinByCode = (e: FormEvent) => {
    e.preventDefault();
    if (joinCode.trim()) {
      onJoinByCode(joinCode.trim().toUpperCase());
    }
  };

  return (
    <div className={clsx('flex flex-col gap-4', className)}>
      {/* Join by code */}
      <form onSubmit={handleJoinByCode} className="flex gap-2">
        <Input
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          placeholder="Код комнаты"
          maxLength={8}
          className="flex-1 font-mono uppercase"
          disabled={isJoining}
        />
        <Button
          type="submit"
          variant="primary"
          disabled={!joinCode.trim() || isJoining}
          loading={isJoining}
        >
          Войти
        </Button>
      </form>

      {/* Search & filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Поиск комнат..."
          className="flex-1"
          leftIcon={
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          }
        />
        
        <div className="flex gap-1">
          {/* Status filter */}
          <div className="flex bg-surface-muted rounded-lg p-0.5">
            {(['all', 'waiting', 'playing'] as FilterStatus[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium rounded-md transition-colors',
                  filterStatus === status
                    ? 'bg-primary-500 text-white'
                    : 'text-ink-muted hover:text-ink-base'
                )}
              >
                {status === 'all' && 'Все'}
                {status === 'waiting' && 'Ждут'}
                {status === 'playing' && 'В игре'}
              </button>
            ))}
          </div>

          {/* View mode toggle */}
          <div className="flex bg-surface-muted rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={clsx(
                'p-1.5 rounded-md transition-colors',
                viewMode === 'cards'
                  ? 'bg-primary-500 text-white'
                  : 'text-ink-muted hover:text-ink-base'
              )}
              aria-label="Карточки"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={clsx(
                'p-1.5 rounded-md transition-colors',
                viewMode === 'list'
                  ? 'bg-primary-500 text-white'
                  : 'text-ink-muted hover:text-ink-base'
              )}
              aria-label="Список"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="p-3 rounded-lg bg-error-500/10 border border-error-500/20 text-error-400 text-sm">
          {error}
        </div>
      )}

      {/* Loading state */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 text-ink-muted">
          <Spinner size="lg" />
          <span className="mt-3 text-sm">Загрузка комнат...</span>
        </div>
      ) : filteredRooms.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <span className="text-5xl mb-3">🎮</span>
          <h3 className="text-lg font-semibold text-ink-base mb-1">
            {searchQuery || filterStatus !== 'all' ? 'Комнаты не найдены' : 'Нет активных комнат'}
          </h3>
          <p className="text-sm text-ink-muted mb-4">
            {searchQuery || filterStatus !== 'all'
              ? 'Попробуйте изменить фильтры'
              : 'Создайте первую комнату или присоединитесь по коду'}
          </p>
          <Button variant="primary" onClick={onCreateRoom}>
            Создать комнату
          </Button>
        </div>
      ) : (
        /* Room list */
        <div
          className={clsx(
            viewMode === 'cards'
              ? 'grid gap-4 grid-cols-1 sm:grid-cols-2'
              : 'flex flex-col gap-2'
          )}
        >
          {filteredRooms.map((room) =>
            viewMode === 'cards' ? (
              <RoomCard
                key={room.id}
                room={room}
                onJoin={onJoinRoom}
                disabled={isJoining}
              />
            ) : (
              <RoomListItem
                key={room.id}
                room={room}
                onJoin={onJoinRoom}
                disabled={isJoining}
              />
            )
          )}
        </div>
      )}

      {/* Create room FAB (mobile) */}
      <button
        type="button"
        onClick={onCreateRoom}
        className={clsx(
          'fixed bottom-20 right-4 md:hidden',
          'flex items-center justify-center',
          'h-14 w-14 rounded-full',
          'bg-primary-500 text-white shadow-lg',
          'hover:bg-primary-600 active:scale-95',
          'transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-base',
          'safe-area-bottom'
        )}
        aria-label="Создать комнату"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  );
}

export default MobileRoomList;
