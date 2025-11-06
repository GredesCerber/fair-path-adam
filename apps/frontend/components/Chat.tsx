import { useEffect, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { Card } from '@fairpath/ui';
import { socketClient } from '../lib/socket';

interface Message {
  id: string;
  author: string;
  text: string;
}

export interface ChatProps {
  roomId: string;
}

// @todo: Replace with backend-delivered chat stream.
export const Chat = ({ roomId }: ChatProps) => {
  const { t } = useTranslation('common');
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    socketClient.on('chat:message', (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    return () => {
      socketClient.off('chat:message');
    };
  }, []);

  const sendMessage = () => {
    if (!draft.trim()) return;
    const message: Message = {
      id: crypto.randomUUID(),
      author: t('chat.you'),
      text: draft,
    };

    setMessages((prev) => [...prev, message]);
    socketClient.emit('chat:message', { roomId, text: draft });
    setDraft('');
  };

  return (
    <Card className="flex h-full flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto">
        {messages.map((message) => (
          <div className="rounded bg-slate-900 p-2 text-sm" key={message.id}>
            <p className="font-semibold">{message.author}</p>
            <p>{message.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          className="flex-1 rounded border border-white/10 bg-slate-900 p-2 text-sm"
          placeholder={t('chat.placeholder')}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          className="rounded bg-primary px-3 py-2 text-sm font-semibold"
          onClick={sendMessage}
        >
          {t('chat.send')}
        </button>
      </div>
    </Card>
  );
};
