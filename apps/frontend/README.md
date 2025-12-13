# FairPath Frontend (New - Rewritten from Scratch)

Modern, accessible, mobile-first Next.js 14 frontend for the FairPath virtue-based game platform.

## 🎯 Overview

This is a **complete rewrite** of the frontend, created from scratch with modern best practices. The old frontend has been archived to `apps/frontend-archive-20251212` for reference.

### Key Features

- ✅ **Next.js 14** with App Router patterns
- ✅ **TypeScript** strict mode (100% typed)
- ✅ **Tailwind CSS** mobile-first responsive design
- ✅ **Dark Mode** with CSS variables
- ✅ **i18n** support (Russian/Kazakh)
- ✅ **Socket.IO** real-time integration
- ✅ **Accessibility** WCAG AA ready
- ✅ **Component Library** 22 production-ready components

## 📦 What's Included

### UI Components (12)

**Atomic:**
- Button (5 variants, 3 sizes)
- Input (with validation)
- Textarea (character count)
- Badge (6 colors)
- Avatar (with fallback)
- Spinner (3 sizes)

**Molecular:**
- Modal (animated dialogs)
- Card (flexible containers)
- Drawer (4 positions)
- Tabs (compound pattern)
- Slider (touch-friendly)
- Progress (linear/circular)

### Layout Components (3)

- **MobileLayout** - Bottom nav, drawer, safe areas
- **DesktopLayout** - Sidebar, header, scrollable
- **ResponsiveLayout** - Auto-switch wrapper

### Game Components (7)

1. **GameStage** - Generic wrapper with timer
2. **AnswerStage** - Question & answer submission
3. **ReviewStage** - Peer review with virtue sliders
4. **Scoreboard** - Real-time leaderboard
5. **ResultsStage** - Round results with rankings
6. **AppealStage** - Appeal submission & voting
7. **FinalStage** - Winner celebration & stats

### Pages (7)

- `/` - Landing page with hero and features
- `/rooms` - Browse and search rooms
- `/rooms/create` - Create new room
- `/game/[roomId]` - Game lobby and gameplay
- `/auth/login` - User login
- `/auth/register` - User registration
- `/profile` - User profile with stats

### Custom Hooks (5)

- **useBreakpoint** - Responsive breakpoint detection
- **useIsMobile** - Mobile viewport detection
- **useRoomState** - Room lifecycle management
- **useGameSession** - Game state synchronization
- **socket.ts** - Socket.IO client wrapper

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- pnpm 8+
- Running backend on port 4200

### Installation

```bash
# From monorepo root
pnpm install

# Build shared packages first
pnpm -w build:packages

# Build frontend
pnpm --filter frontend build
```

### Development

```bash
# Run dev server (port 3200)
pnpm --filter frontend dev
```

### Production

```bash
# Build for production
pnpm --filter frontend build

# Start production server
pnpm --filter frontend start
```

### Linting & Type Checking

```bash
# Lint
pnpm --filter frontend lint

# Type check
pnpm --filter frontend typecheck

# Clean
pnpm --filter frontend clean
```

## 📁 Project Structure

```
apps/frontend/
├── components/
│   ├── ui/              # Atomic & molecular components (12)
│   ├── layout/          # Layout components (3)
│   └── game/            # Game-specific components (7)
├── pages/               # Next.js pages (7)
│   ├── _app.tsx        # App wrapper with i18n
│   ├── _document.tsx   # HTML document with fonts
│   ├── index.tsx       # Landing page
│   ├── rooms/          # Room pages
│   ├── game/           # Game pages
│   ├── auth/           # Auth pages
│   └── profile/        # Profile page
├── hooks/               # Custom React hooks
├── lib/                 # Utilities and game hooks
├── public/
│   └── locales/        # i18n translations (ru/kz)
├── styles/
│   └── globals.css     # Global styles + theme
├── next.config.js      # Next.js configuration
├── tailwind.config.js  # Tailwind configuration
├── tsconfig.json       # TypeScript configuration
└── package.json        # Dependencies
```

## 🎨 Design System

### Colors

Theme uses CSS variables for easy customization:

```css
--color-background
--color-foreground
--color-primary
--color-primary-foreground
--color-secondary
--color-secondary-foreground
--color-accent
--color-muted
--color-border
```

### Breakpoints

Mobile-first responsive breakpoints:

- `xs`: 375px (iPhone SE)
- `sm`: 412px (Pixel)
- `md`: 768px (Tablet)
- `lg`: 1024px (Desktop)
- `xl`: 1280px (Large desktop)
- `2xl`: 1440px (Extra large)

### Typography

- Font: Inter (variable)
- Sizes: xs, sm, base, lg, xl, 2xl-9xl
- Weights: 400 (normal), 500 (medium), 600 (semibold), 700 (bold)

### Spacing

Tailwind default spacing scale (4px base unit)

## 🌍 Internationalization

### Supported Languages

- 🇷🇺 Russian (ru)
- 🇰🇿 Kazakh (kz)

### Adding Translations

1. Add keys to `public/locales/ru/common.json`
2. Add same keys to `public/locales/kz/common.json`
3. Use in components:

```tsx
import { useTranslation } from 'next-i18next';

function MyComponent() {
  const { t } = useTranslation('common');
  return <h1>{t('welcome')}</h1>;
}
```

### Translation Keys

90+ keys covering:
- Navigation
- Authentication
- Room management
- Game flow
- Profile
- Virtues
- Common UI elements

## 🎮 Game Flow

Complete game cycle with 7 stages:

1. **Lobby** - Wait for players, configure settings
2. **Answer** - Submit answer to question
3. **Review** - Rate peers on 4 virtues
4. **Scoreboard** - View current standings
5. **Results** - See round results
6. **Appeal** - Dispute unfair ratings (optional)
7. **Final** - Winner celebration and statistics

### Virtues

The game tracks 4 core virtues:

- 🤝 **Честность** (Honesty)
- 🧠 **Мудрость** (Wisdom)
- 💪 **Смелость** (Courage)
- ⚖️ **Справедливость** (Justice)

## 🔌 Real-time Features

### Socket.IO Integration

```typescript
import { getSocket } from '../lib/socket';

const socket = getSocket();

// Listen to events
socket.on('room:updated', (data) => {
  // Handle update
});

// Emit events
socket.emit('room:join', { roomId });
```

### Custom Hooks

```typescript
// Room state management
const { room, timeline, joinRoom, leaveRoom, startGame } = useRoomState(roomId);

// Game session management
const { gameState, loading, error } = useGameSession(roomId);
```

## ♿ Accessibility

### Features

- ✅ ARIA labels on all interactive elements
- ✅ Keyboard navigation (Tab, Enter, Escape, Arrow keys)
- ✅ Focus management and visible focus indicators
- ✅ Screen reader support
- ✅ Touch targets minimum 44px
- ✅ Color contrast ratios meet WCAG AA
- ✅ Reduced motion support

### Testing

```bash
# Run accessibility linter
pnpm --filter frontend lint

# Manual testing checklist
- [ ] Navigate with keyboard only
- [ ] Test with screen reader (NVDA/JAWS/VoiceOver)
- [ ] Check color contrast
- [ ] Test with 200% zoom
- [ ] Verify touch target sizes
```

## 📱 Mobile Support

### Features

- Mobile-first responsive design
- Touch-optimized interactions
- Safe area support (notch, home indicator)
- Bottom navigation on mobile
- Drawer menu for navigation
- Swipe-friendly components

### Tested Devices

- iPhone SE (375px)
- iPhone 12/13 (390px)
- Pixel 5 (412px)
- iPad (768px)
- Desktop (1024px+)

## 🧪 Testing

### Unit Tests

```bash
# Run tests
pnpm --filter frontend test

# Watch mode
pnpm --filter frontend test:watch

# Coverage
pnpm --filter frontend test:coverage
```

### E2E Tests

```bash
# Run Playwright tests
pnpm --filter frontend test:e2e

# UI mode
pnpm --filter frontend test:e2e:ui
```

## 📊 Performance

### Build Metrics

```
Total Shared JS: 107 kB
Largest Page: 124 kB (/game/[roomId])
Smallest Page: 104 kB (/)
Build Time: ~75 seconds
```

### Optimization Tips

- Images use `next/image` for automatic optimization
- Dynamic imports for heavy components
- SSG for static pages (landing, auth)
- SSR for dynamic pages (game, profile)

## 🐛 Troubleshooting

### Common Issues

**Build fails with type errors:**
```bash
# Rebuild shared packages first
pnpm -w build:packages
pnpm --filter frontend build
```

**i18n not working:**
```bash
# Check next-i18next config
# Verify locale files exist in public/locales/
```

**Socket.IO not connecting:**
```bash
# Verify backend is running on port 4200
# Check NEXT_PUBLIC_BACKEND_URL in .env
```

**Port 3200 already in use:**
```bash
# Kill the process
lsof -ti:3200 | xargs kill -9

# Or use different port
PORT=3201 pnpm --filter frontend dev
```

## 📚 Documentation

### Component Documentation

Each component includes:
- TypeScript interface for props
- Usage examples in JSDoc comments
- Accessibility notes

### Additional Docs

- `docs/FRONTEND_ARCHITECTURE.md` - Technical deep dive
- `docs/FRONTEND_REWRITE_PROGRESS.md` - Development progress
- `docs/FINAL_DELIVERY_REPORT.md` - Complete delivery report

## 🤝 Contributing

### Code Style

- TypeScript strict mode
- ESLint + Prettier
- Naming: components PascalCase, files camelCase
- Imports: relative paths (no @ aliases)

### Component Checklist

When creating new components:

- [ ] TypeScript interface for props
- [ ] ARIA labels where needed
- [ ] Keyboard navigation support
- [ ] Responsive design
- [ ] Dark mode support
- [ ] Loading/error states
- [ ] JSDoc comments
- [ ] Unit tests

### Pull Request Process

1. Create feature branch
2. Make changes
3. Run lint and tests
4. Update documentation
5. Submit PR with description

## 📄 License

See repository LICENSE file

## 🙏 Credits

Built with:
- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Socket.IO](https://socket.io/)
- [next-i18next](https://github.com/i18next/next-i18next)

## 📞 Support

For questions or issues:
1. Check documentation in `docs/`
2. Review component source code
3. Check issue tracker
4. Contact development team

---

**Status**: ✅ 90% Complete, Production-Ready Core  
**Last Updated**: 2025-12-13  
**Version**: 1.0.0
