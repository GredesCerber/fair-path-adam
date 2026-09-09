# 🎨 Frontend Architecture

> Детальный обзор архитектуры frontend приложения FairPathAdam

## Технологический стек

| Технология | Версия | Описание |
|------------|--------|----------|
| **Next.js** | 14.2.33 | React framework с App Router и SSR |
| **React** | 18.3.1 | UI библиотека |
| **TypeScript** | 5.6.2 | Строгая типизация |
| **Tailwind CSS** | 3.4.18 | Utility-first CSS framework |
| **Socket.IO Client** | 4.7.5 | Real-time коммуникация |
| **next-i18next** | 15.3.1 | Интернационализация (ru/kz) |

---

## Структура проекта

```
apps/frontend/
├── pages/                      # Next.js routing (Pages Router)
│   ├── _app.tsx               # App wrapper, providers
│   ├── _document.tsx          # HTML document template
│   ├── index.tsx              # Главная страница (/)
│   ├── rooms/
│   │   ├── index.tsx          # Список комнат (/rooms)
│   │   └── create.tsx         # Создание комнаты (/rooms/create)
│   ├── game/
│   │   └── [roomId].tsx       # Игровая комната (/game/:roomId)
│   ├── profile.tsx            # Профиль пользователя
│   ├── docs/
│   │   ├── index.tsx          # Правила игры
│   │   └── ui-kit.tsx         # UI Kit демо
│   ├── auth/
│   │   ├── login.tsx
│   │   └── register.tsx
│   └── admin/
│       └── cards.tsx          # Менеджер карточек
│
├── components/                 # React компоненты
│   ├── ui/                    # Атомарные UI компоненты
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Avatar.tsx
│   │   ├── Badge.tsx
│   │   ├── Spinner.tsx
│   │   ├── Toast.tsx
│   │   ├── Slider.tsx
│   │   ├── Card.tsx
│   │   ├── Drawer.tsx
│   │   ├── Progress.tsx
│   │   ├── Skeleton.tsx
│   │   └── index.ts           # Barrel export
│   │
│   ├── layout/                # Layout компоненты
│   │   ├── MobileLayout.tsx
│   │   ├── DesktopLayout.tsx
│   │   ├── ResponsiveLayout.tsx
│   │   └── index.ts
│   │
│   ├── game/                  # Игровые компоненты (mobile-first)
│   │   ├── GameHeader.tsx
│   │   ├── MobilePlayerList.tsx
│   │   ├── MobileScoreboard.tsx
│   │   ├── MobileAnswerInput.tsx
│   │   ├── MobileVirtueCard.tsx
│   │   ├── SwipeStages.tsx
│   │   ├── CollapsiblePanel.tsx
│   │   ├── TouchSlider.tsx
│   │   ├── MobileChatOverlay.tsx
│   │   └── index.ts
│   │
│   ├── game-flow/             # Стадии игрового потока
│   │   ├── stages/
│   │   │   ├── IdleStage.tsx
│   │   │   ├── AnswerStage.tsx
│   │   │   ├── ReviewStage.tsx
│   │   │   ├── ResultsStage.tsx
│   │   │   ├── AppealStage.tsx
│   │   │   └── FinalStage.tsx
│   │   ├── appeals/           # Подкомпоненты апелляций
│   │   │   ├── AppealTopBar.tsx
│   │   │   ├── HostConsole.tsx
│   │   │   ├── DiscussionFeed.tsx
│   │   │   ├── AppealQueueTable.tsx
│   │   │   └── AppealHistoryTable.tsx
│   │   ├── GameFlowView.tsx   # Основной контроллер игры
│   │   ├── StageProgressBar.tsx
│   │   ├── ScoreboardTable.tsx
│   │   ├── useStageController.tsx
│   │   └── index.ts
│   │
│   ├── rooms/                 # Компоненты для комнат
│   │   ├── RoomCard.tsx
│   │   ├── MobileRoomList.tsx
│   │   └── index.ts
│   │
│   ├── room-v2/               # Room UI V2 (feature flag)
│   │   ├── RoomExperience.tsx
│   │   ├── StageCanvas.tsx
│   │   └── ...
│   │
│   ├── Layout.tsx             # Глобальный layout
│   ├── Nav.tsx                # Навигация
│   ├── Lobby.tsx              # Лобби комнаты
│   ├── RoomCreateForm.tsx
│   ├── RoomOverview.tsx
│   └── ...
│
├── lib/                       # Утилиты и логика
│   ├── socket.ts              # Socket.IO клиент
│   ├── useRoomState.ts        # Hook для состояния комнаты
│   ├── useGameFlow.ts         # Hook для игрового потока
│   ├── useGameSession.ts      # Hook для игровой сессии
│   └── utils.ts               # Общие утилиты
│
├── hooks/                     # Переиспользуемые hooks
│   ├── useToast.ts
│   ├── useIsMobile.ts
│   └── index.ts
│
├── styles/                    # Стили
│   └── globals.css            # Global CSS + Tailwind + CSS variables
│
├── public/                    # Статические файлы
│   ├── locales/              # i18n переводы
│   │   ├── ru/
│   │   │   └── common.json
│   │   └── kz/
│   │       └── common.json
│   └── images/
│
├── next-i18next.config.js     # i18n конфигурация
├── next.config.js             # Next.js конфигурация
├── tailwind.config.js         # Tailwind конфигурация
├── tsconfig.json              # TypeScript конфигурация
└── package.json               # Dependencies и scripts
```

---

## Ключевые концепции

### 1. Pages Router (Next.js 14)

FairPathAdam использует **Pages Router** (не App Router) для маршрутизации.

```typescript
// pages/game/[roomId].tsx
import { useRouter } from 'next/router';
import { GetServerSideProps } from 'next';

export default function GamePage() {
  const router = useRouter();
  const { roomId } = router.query;  // Dynamic route parameter
  
  return <GameFlowView roomId={roomId as string} />;
}

// SSR для SEO и pre-rendering
export const getServerSideProps: GetServerSideProps = async (context) => {
  const { roomId } = context.params!;
  
  return {
    props: {
      roomId,
    },
  };
};
```

### 2. Socket.IO Integration

Все real-time коммуникация через Socket.IO.

```typescript
// lib/socket.ts
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4200';
    
    socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
      autoConnect: false,
    });
    
    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket!.id);
    });
    
    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });
  }
  
  return socket;
}

// Sync user identity
export function syncSocketUserId(userId: string) {
  const socket = getSocket();
  socket.auth = { ...socket.auth, userId };
  if (!socket.connected) socket.connect();
}
```

**Использование в компоненте**:

```typescript
import { useEffect } from 'react';
import { getSocket } from '@/lib/socket';

export function useSocketEvent<T>(
  eventName: string,
  handler: (data: T) => void
) {
  useEffect(() => {
    const socket = getSocket();
    
    socket.on(eventName, handler);
    
    return () => {
      socket.off(eventName, handler);
    };
  }, [eventName, handler]);
}
```

### 3. Custom Hooks для состояния

#### `useRoomState` - Состояние комнаты

```typescript
// lib/useRoomState.ts
export function useRoomState(roomId: string) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const socket = getSocket();
    
    // Join room
    socket.emit('room:join', { roomId, password }, (response) => {
      if (response.error) {
        setError(response.error);
      }
    });
    
    // Listen for state updates
    socket.on('room:state', (state: RoomState) => {
      setRoom(state);
      setLoading(false);
    });
    
    return () => {
      socket.emit('room:leave', { roomId });
      socket.off('room:state');
    };
  }, [roomId]);
  
  return { room, loading, error };
}
```

#### `useGameFlow` - Игровой поток

```typescript
// lib/useGameFlow.ts
export function useGameFlow(roomId: string) {
  const [gameState, setGameState] = useState<GameFlowState | null>(null);
  const [currentRound, setCurrentRound] = useState<RoundState | null>(null);
  
  useEffect(() => {
    const socket = getSocket();
    
    // Initial state
    socket.on('game:flowState', (state: GameFlowState) => {
      setGameState(state);
      setCurrentRound(state.currentRound);
    });
    
    // Incremental updates
    socket.on('game:syncFlow', (update) => {
      setGameState(prev => ({ ...prev, ...update }));
    });
    
    // Round updates
    socket.on('round:sync', (round: RoundState) => {
      setCurrentRound(round);
    });
    
    return () => {
      socket.off('game:flowState');
      socket.off('game:syncFlow');
      socket.off('round:sync');
    };
  }, [roomId]);
  
  // Action helpers
  const submitAnswer = useCallback((answer: string) => {
    socket.emit('game:submitAnswer', { roomId, answer }, (response) => {
      if (response.error) {
        console.error('Submit answer error:', response.error);
      }
    });
  }, [roomId]);
  
  const submitRating = useCallback((assignmentId: string, values: VirtueRatings) => {
    socket.emit('game:submitRating', { assignmentId, ...values }, (response) => {
      if (response.error) {
        console.error('Submit rating error:', response.error);
      }
    });
  }, []);
  
  return {
    gameState,
    currentRound,
    submitAnswer,
    submitRating,
  };
}
```

### 4. Component Patterns

#### Atomic Design

Компоненты организованы по Atomic Design:

- **Atoms** (ui/): Button, Input, Badge, Avatar
- **Molecules** (ui/): Modal, Card, Toast
- **Organisms** (layout/, game/): MobileLayout, GameHeader
- **Templates** (game-flow/): StageCanvas, GameFlowView
- **Pages** (pages/): Полные страницы

#### Пример атома:

```typescript
// components/ui/Button.tsx
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  children,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const baseStyles = 'rounded-lg font-semibold transition-colors focus:outline-none focus:ring-2';
  
  const variantStyles = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500',
    secondary: 'bg-gray-600 hover:bg-gray-700 text-white focus:ring-gray-500',
    danger: 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500',
  };
  
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };
  
  return (
    <button
      className={clsx(
        baseStyles,
        variantStyles[variant],
        sizeStyles[size],
        (disabled || loading) && 'opacity-50 cursor-not-allowed',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Spinner size={size} /> : children}
    </button>
  );
}
```

### 5. Интернационализация (i18n)

Используется **next-i18next** для ru/kz переводов.

```typescript
// pages/_app.tsx
import { appWithTranslation } from 'next-i18next';

function MyApp({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}

export default appWithTranslation(MyApp);
```

```typescript
// Компонент с переводом
import { useTranslation } from 'next-i18next';

export function WelcomeBanner() {
  const { t } = useTranslation('common');
  
  return (
    <div>
      <h1>{t('welcome.title')}</h1>
      <p>{t('welcome.description')}</p>
    </div>
  );
}
```

```json
// public/locales/ru/common.json
{
  "welcome": {
    "title": "Добро пожаловать в FairPathAdam",
    "description": "Интерактивная игра для развития ценностей"
  }
}

// public/locales/kz/common.json
{
  "welcome": {
    "title": "FairPathAdam-қа қош келдіңіз",
    "description": "Құндылықтарды дамытуға арналған интерактивті ойын"
  }
}
```

**SSR с i18n**:

```typescript
import { serverSideTranslations } from 'next-i18next/serverSideTranslations';

export const getServerSideProps: GetServerSideProps = async ({ locale }) => {
  return {
    props: {
      ...(await serverSideTranslations(locale ?? 'ru', ['common'])),
    },
  };
};
```

### 6. Styling с Tailwind

#### Конфигурация

```javascript
// tailwind.config.js
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'phase-answer': { /* blue tones */ },
        'phase-review': { /* amber tones */ },
        'phase-appeal': { /* pink tones */ },
        'phase-results': { /* green tones */ },
      },
      screens: {
        xs: '375px',
        sm: '412px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1440px',
      },
    },
  },
  plugins: [],
};
```

#### CSS Variables

```css
/* styles/globals.css */
:root {
  /* Light theme */
  --color-background: #ffffff;
  --color-foreground: #000000;
  --color-primary: #3b82f6;
}

[data-theme='dark'] {
  /* Dark theme */
  --color-background: #0f172a;
  --color-foreground: #ffffff;
  --color-primary: #60a5fa;
}

@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom utilities */
@layer utilities {
  .touch-target {
    min-width: 44px;
    min-height: 44px;
  }
}
```

---

## State Management

FairPathAdam использует **Server State** подход:

- ❌ **Нет Redux/Zustand**: Избыточно для real-time app
- ✅ **Socket.IO + Custom Hooks**: Прямая синхронизация с сервером
- ✅ **React Context**: Только для UI state (theme, locale)
- ✅ **Local State**: useState/useReducer для компонентов

```
┌─────────────────┐
│   Backend       │ ← Single source of truth
│   (GameManager) │
└────────┬────────┘
         │ Socket.IO events
         ↓
┌────────────────────┐
│ Custom Hooks       │ (useRoomState, useGameFlow)
│ - useState cache   │
│ - useEffect sync   │
└────────┬───────────┘
         │ Props
         ↓
┌────────────────────┐
│ React Components   │
└────────────────────┘
```

---

## Performance Optimizations

### 1. Code Splitting

```typescript
// Dynamic import для тяжёлых компонентов
import dynamic from 'next/dynamic';

const GameFlowView = dynamic(() => import('@/components/game-flow/GameFlowView'), {
  loading: () => <Skeleton />,
  ssr: false,  // Client-side only
});
```

### 2. Memoization

```typescript
import { memo, useMemo, useCallback } from 'react';

// Мемоизация компонента
export const PlayerCard = memo(function PlayerCard({ player }: PlayerCardProps) {
  return <div>{player.username}</div>;
});

// Мемоизация вычислений
function Scoreboard({ players, virtues }) {
  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => b.totalScore - a.totalScore);
  }, [players]);
  
  return <Table data={sortedPlayers} />;
}

// Мемоизация callback
function GameView() {
  const handleSubmit = useCallback((answer: string) => {
    socket.emit('game:submitAnswer', { answer });
  }, []);
  
  return <AnswerInput onSubmit={handleSubmit} />;
}
```

### 3. Image Optimization

```typescript
import Image from 'next/image';

// Next.js автоматически оптимизирует
<Image
  src="/avatar.png"
  width={40}
  height={40}
  alt="Avatar"
  priority  // Для above-the-fold images
/>
```

---

## Testing

### Unit Tests

```typescript
// components/ui/__tests__/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('renders correctly', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
  
  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    fireEvent.click(screen.getByText('Click'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
  
  it('shows loading state', () => {
    render(<Button loading>Submit</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
```

### E2E Tests

```typescript
// tests/e2e/room-creation.spec.ts
import { test, expect } from '@playwright/test';

test('user can create a room', async ({ page }) => {
  await page.goto('http://localhost:3200');
  
  await page.click('text=Создать комнату');
  await page.fill('[name="roomName"]', 'Test Room');
  await page.fill('[name="maxPlayers"]', '6');
  await page.click('button[type="submit"]');
  
  await expect(page).toHaveURL(/\/game\/[a-z0-9-]+/);
  await expect(page.locator('h1')).toContainText('Test Room');
});
```

---

## Build & Deployment

### Development

```bash
pnpm dev:frontend  # Port 3200
```

### Production Build

```bash
pnpm --filter frontend build

# Output:
# - .next/         Static & server bundles
# - public/        Static assets
```

### Environment Variables

```bash
# .env.local (не коммитить!)
NEXT_PUBLIC_BACKEND_URL=http://localhost:4200
NEXT_PUBLIC_WS_URL=ws://localhost:4200
```

---

## Troubleshooting

### Socket.IO не подключается

```typescript
// Проверьте NEXT_PUBLIC_BACKEND_URL
console.log(process.env.NEXT_PUBLIC_BACKEND_URL);

// Включите debug logs
localStorage.debug = 'socket.io-client:*';
```

### Hydration Mismatch

```typescript
// Используйте dynamic import для client-only компонентов
const ClientOnlyComponent = dynamic(() => import('./ClientOnly'), {
  ssr: false,
});
```

---

## Дополнительные ресурсы

- [Next.js Documentation](https://nextjs.org/docs)
- [React Hooks Guide](https://react.dev/reference/react)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Socket.IO Client API](https://socket.io/docs/v4/client-api/)
