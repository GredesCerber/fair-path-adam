import { ReactNode, useState, useCallback } from 'react';
import clsx from 'clsx';
import { Card } from '@fairpath/ui';

import { roomChrome, roomSurfaces } from './styles';

export type RightRailTab = 'chat' | 'appeals' | 'tips';

export interface RightRailProps {
  /** Chat panel content */
  chat?: ReactNode;
  /** Appeals panel content */
  appeals?: ReactNode;
  /** Tips/help panel content */
  tips?: ReactNode;
  /** Default active tab */
  defaultTab?: RightRailTab;
  /** Tab labels */
  labels?: {
    chat?: string;
    appeals?: string;
    tips?: string;
  };
  /** Hide tabs and show single content */
  singleMode?: boolean;
  /** Additional class names */
  className?: string;
}

/**
 * RightRail provides a tabbed sidebar for chat, appeals, and tips.
 * On mobile, this collapses into a drawer.
 */
export function RightRail({
  chat,
  appeals,
  tips,
  defaultTab = 'chat',
  labels = {},
  singleMode = false,
  className = '',
}: RightRailProps) {
  const [activeTab, setActiveTab] = useState<RightRailTab>(defaultTab);

  const tabs: Array<{ id: RightRailTab; label: string; content: ReactNode }> = [];
  
  if (chat) {
    tabs.push({ id: 'chat', label: labels.chat ?? 'Чат', content: chat });
  }
  if (appeals) {
    tabs.push({ id: 'appeals', label: labels.appeals ?? 'Апелляции', content: appeals });
  }
  if (tips) {
    tabs.push({ id: 'tips', label: labels.tips ?? 'Подсказки', content: tips });
  }

  const handleTabChange = useCallback((tab: RightRailTab) => {
    setActiveTab(tab);
  }, []);

  // If single mode or only one tab, show content directly
  if (singleMode || tabs.length <= 1) {
    const content = tabs.find(t => t.id === activeTab)?.content ?? tabs[0]?.content;
    return (
      <div className={clsx('flex h-full flex-col', className)}>
        {content}
      </div>
    );
  }

  const activeContent = tabs.find(t => t.id === activeTab)?.content;

  return (
    <div className={clsx('flex h-full flex-col', className)}>
      {/* Tab bar */}
      <div className={clsx(roomChrome.sticky, 'flex overflow-hidden rounded-2xl px-1 py-1') }>
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTabChange(tab.id)}
            className={`flex-1 px-4 py-2.5 text-xs font-medium uppercase tracking-wide transition-colors ${
              activeTab === tab.id
                ? 'text-emerald-300 border-b-2 border-emerald-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="mt-3 flex-1 overflow-hidden">
        <div className={clsx(roomSurfaces.primary, 'h-full overflow-hidden')}>{activeContent}</div>
      </div>
    </div>
  );
}

export interface ChatPanelProps {
  /** Messages to display */
  messages: Array<{
    id: string;
    authorId: string;
    authorName: string;
    text: string;
    timestamp: string;
    isSystem?: boolean;
  }>;
  /** Current user ID for highlighting own messages */
  selfId?: string | null;
  /** Input value */
  inputValue: string;
  /** Input change handler */
  onInputChange: (value: string) => void;
  /** Submit handler */
  onSubmit: () => void;
  /** Submit disabled state */
  submitDisabled?: boolean;
  /** Placeholder text */
  placeholder?: string;
  /** Empty state label */
  emptyLabel?: string;
}

/**
 * ChatPanel displays messages and provides input for chat.
 */
export function ChatPanel({
  messages,
  selfId,
  inputValue,
  onInputChange,
  onSubmit,
  submitDisabled = false,
  placeholder = 'Напишите сообщение...',
  emptyLabel = 'Сообщений пока нет',
}: ChatPanelProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-slate-500">{emptyLabel}</p>
          </div>
        ) : (
          messages.map(msg => {
            const isSelf = msg.authorId === selfId;
            const isSystem = msg.isSystem;

            if (isSystem) {
              return (
                <div key={msg.id} className="text-center py-1">
                  <span className="text-xs text-slate-500 italic">{msg.text}</span>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`rounded-lg p-2.5 text-sm ${
                  isSelf
                    ? 'bg-emerald-500/10 border border-emerald-500/20 ml-4'
                    : 'bg-slate-800/50 border border-slate-700/40 mr-4'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className={`text-xs font-medium ${isSelf ? 'text-emerald-300' : 'text-slate-300'}`}>
                    {msg.authorName}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-slate-200 break-words">{msg.text}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <div className="border-t border-slate-800/60 p-3 bg-slate-950/80 backdrop-blur-sm">
        <div className="flex gap-2">
          <textarea
            className="flex-1 rounded-lg border border-slate-700/60 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none resize-none"
            rows={1}
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
          />
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitDisabled || !inputValue.trim()}
            className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white text-sm font-medium transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

export interface TipsPanelProps {
  /** Tips to display */
  tips: Array<{
    id: string;
    title: string;
    content: string;
    type?: 'info' | 'warning' | 'success';
  }>;
  /** Empty state label */
  emptyLabel?: string;
}

/**
 * TipsPanel displays contextual tips and hints.
 */
export function TipsPanel({
  tips,
  emptyLabel = 'Подсказок пока нет',
}: TipsPanelProps) {
  const typeColors = {
    info: 'border-sky-500/30 bg-sky-500/10',
    warning: 'border-amber-500/30 bg-amber-500/10',
    success: 'border-emerald-500/30 bg-emerald-500/10',
  };

  const iconColors = {
    info: 'text-sky-400',
    warning: 'text-amber-400',
    success: 'text-emerald-400',
  };

  if (tips.length === 0) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <p className="text-sm text-slate-500">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div className="p-3 space-y-3 overflow-y-auto">
      {tips.map(tip => (
        <Card
          key={tip.id}
          className={`border ${typeColors[tip.type ?? 'info']}`}
        >
          <div className="p-3 space-y-1.5">
            <div className="flex items-center gap-2">
              <svg className={`w-4 h-4 ${iconColors[tip.type ?? 'info']}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-medium text-slate-100">{tip.title}</span>
            </div>
            <p className="text-xs text-slate-300">{tip.content}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
