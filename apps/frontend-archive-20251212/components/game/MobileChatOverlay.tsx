import { useState, useRef, useEffect, type FormEvent } from 'react';
import clsx from 'clsx';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  content: string;
  timestamp: Date;
  type?: 'message' | 'system' | 'action';
}

export interface MobileChatOverlayProps {
  messages: ChatMessage[];
  currentUserId: string;
  onSendMessage: (content: string) => void;
  isOpen: boolean;
  onClose: () => void;
  unreadCount?: number;
  disabled?: boolean;
  className?: string;
}

export function MobileChatOverlay({
  messages,
  currentUserId,
  onSendMessage,
  isOpen,
  onClose,
  disabled = false,
  className,
}: MobileChatOverlayProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed && !disabled) {
      onSendMessage(trimmed);
      setInput('');
    }
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('ru', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Чат"
      size="full"
      className={className}
    >
      <div className="flex flex-col h-[70vh] max-h-[600px]">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 scrollbar-thin">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-ink-muted">
              <span className="text-4xl mb-2">💬</span>
              <span className="text-sm">Сообщений пока нет</span>
            </div>
          ) : (
            messages.map((msg) => (
              <ChatBubble
                key={msg.id}
                message={msg}
                isSelf={msg.userId === currentUserId}
                formatTime={formatTime}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={handleSubmit}
          className="flex gap-2 p-4 border-t border-white/5 bg-surface-muted/50"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Написать сообщение..."
            disabled={disabled}
            maxLength={500}
            className={clsx(
              'flex-1 px-4 py-2.5 rounded-full',
              'bg-surface-elevated text-ink-base placeholder:text-ink-subtle',
              'border border-white/10',
              'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent',
              'transition-all',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!input.trim() || disabled}
            className="rounded-full px-4"
            aria-label="Отправить"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </Button>
        </form>
      </div>
    </Modal>
  );
}

// Chat bubble component
interface ChatBubbleProps {
  message: ChatMessage;
  isSelf: boolean;
  formatTime: (date: Date) => string;
}

function ChatBubble({ message, isSelf, formatTime }: ChatBubbleProps) {
  if (message.type === 'system') {
    return (
      <div className="flex justify-center">
        <span className="text-xs text-ink-subtle bg-surface-muted px-3 py-1 rounded-full">
          {message.content}
        </span>
      </div>
    );
  }

  if (message.type === 'action') {
    return (
      <div className="flex items-center gap-2 text-sm text-ink-muted italic">
        <Avatar name={message.userName} src={message.userAvatar} size="xs" />
        <span>{message.userName} {message.content}</span>
      </div>
    );
  }

  return (
    <div className={clsx('flex gap-2', isSelf && 'flex-row-reverse')}>
      {!isSelf && (
        <Avatar name={message.userName} src={message.userAvatar} size="sm" className="flex-shrink-0" />
      )}
      
      <div className={clsx('flex flex-col max-w-[75%]', isSelf && 'items-end')}>
        {!isSelf && (
          <span className="text-xs text-ink-subtle mb-1 ml-1">{message.userName}</span>
        )}
        
        <div
          className={clsx(
            'px-3 py-2 rounded-2xl',
            isSelf
              ? 'bg-primary-500 text-white rounded-tr-sm'
              : 'bg-surface-muted text-ink-base rounded-tl-sm'
          )}
        >
          <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        
        <span className="text-xs text-ink-subtle mt-1 mx-1">
          {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}

// Floating chat button with unread badge
export interface ChatFabProps {
  unreadCount?: number;
  onClick: () => void;
  className?: string;
}

export function ChatFab({ unreadCount = 0, onClick, className }: ChatFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'relative flex items-center justify-center',
        'h-14 w-14 rounded-full',
        'bg-primary-500 text-white shadow-lg',
        'hover:bg-primary-600 active:scale-95',
        'transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-base',
        className
      )}
      aria-label={`Открыть чат${unreadCount > 0 ? `, ${unreadCount} непрочитанных` : ''}`}
    >
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
      
      {unreadCount > 0 && (
        <Badge
          variant="error"
          size="sm"
          className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      )}
    </button>
  );
}

export default MobileChatOverlay;
