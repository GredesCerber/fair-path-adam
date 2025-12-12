# 🧪 Testing Strategy

> Comprehensive testing approach for FairPathAdam

## Overview

FairPathAdam employs a multi-layered testing strategy to ensure reliability, performance, and user experience quality across all platforms.

### Testing Pyramid

```
        ╱─────────────────╲
       ╱   E2E Tests       ╲    ← 10-20 critical flows
      ╱     (Playwright)    ╲
     ╱───────────────────────╲
    ╱  Integration Tests     ╲  ← 30-50 service interactions
   ╱     (Jest + Supertest)   ╲
  ╱─────────────────────────────╲
 ╱     Unit Tests               ╲ ← 100-200 functions/components
╱        (Jest + RTL)            ╲
───────────────────────────────────
```

---

## Test Levels

### 1. Unit Tests

**Purpose**: Test individual functions, components, and modules in isolation

**Tools**: Jest + React Testing Library

**Coverage Target**: ≥80%

**Examples**:
- React components (Button, Input, Modal)
- Utility functions (formatDate, calculateScore)
- Hooks (useRoomState, useGameFlow)
- Game engine logic (RoundEngine, GameManager)

**Location**:
- Frontend: `components/__tests__/`, `lib/__tests__/`
- Backend: `services/__tests__/`, `utils/__tests__/`
- Packages: `tests/` in each package

**Sample Test**:

```typescript
// components/ui/__tests__/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from '../Button';

describe('Button', () => {
  it('renders with children', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    fireEvent.click(screen.getByText('Click'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('disables when loading', () => {
    render(<Button loading>Submit</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('applies variant styles', () => {
    render(<Button variant="danger">Delete</Button>);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('bg-red-600');
  });
});
```

### 2. Integration Tests

**Purpose**: Test interactions between multiple modules/services

**Tools**: Jest + Supertest (for API)

**Coverage Target**: ≥60%

**Examples**:
- API endpoints with database
- Socket.IO event handlers
- Service layer interactions
- Game engine with state manager

**Sample Test**:

```typescript
// backend/services/__tests__/roundSessionService.test.ts
import { roundSessionService } from '../roundSessionService';
import { prisma } from '../../lib/prisma';

describe('roundSessionService', () => {
  beforeEach(async () => {
    // Setup test database
    await prisma.$executeRaw`DELETE FROM "Room"`;
  });

  it('creates round session with assignments', async () => {
    const room = await prisma.room.create({
      data: { name: 'Test Room', hostId: 'user-1', status: 'IN_PROGRESS' }
    });

    const session = await roundSessionService.initializeRound(room.id, 1);

    expect(session).toBeDefined();
    expect(session.assignments).toHaveLength(2); // 2 players
    expect(session.roundNumber).toBe(1);
  });

  it('submits answer and updates state', async () => {
    // ... setup round session
    
    await roundSessionService.submitAnswer(sessionId, playerId, 'My answer');
    
    const session = await roundSessionService.getSession(sessionId);
    expect(session.answers).toHaveLength(1);
    expect(session.answers[0].text).toBe('My answer');
  });
});
```

### 3. End-to-End Tests

**Purpose**: Test complete user flows from start to finish

**Tools**: Playwright

**Coverage Target**: All critical paths

**Examples**:
- Create room → join → play → finish
- Appeal flow: submit → discuss → vote → resolve
- Authentication: register → login → play
- Mobile flows: create room on phone, play game

**Sample Test**:

```typescript
// tests/e2e/game-flow.spec.ts
import { test, expect } from '@playwright/test';

test('complete game flow with 2 players', async ({ browser }) => {
  // Setup: 2 players in separate contexts
  const player1 = await browser.newContext();
  const player2 = await browser.newContext();
  
  const p1Page = await player1.newPage();
  const p2Page = await player2.newPage();

  // Player 1: Create room
  await p1Page.goto('http://localhost:3200');
  await p1Page.click('text=Создать комнату');
  await p1Page.fill('[name="roomName"]', 'E2E Test Room');
  await p1Page.fill('[name="maxPlayers"]', '2');
  await p1Page.fill('[name="roundLimit"]', '1');
  await p1Page.click('button[type="submit"]');
  
  // Extract room ID from URL
  const roomUrl = p1Page.url();
  const roomId = roomUrl.split('/').pop();

  // Player 2: Join room
  await p2Page.goto(`http://localhost:3200/game/${roomId}`);
  await p2Page.waitForSelector('text=E2E Test Room');

  // Both players ready
  await p1Page.click('text=Готов');
  await p2Page.click('text=Готов');

  // Player 1 (host): Start game
  await p1Page.click('text=Начать игру');

  // Phase 1: Answer
  await p1Page.waitForSelector('text=Ответьте на ситуацию');
  await p1Page.fill('textarea[name="answer"]', 'Player 1 answer');
  await p1Page.click('text=Отправить ответ');

  await p2Page.fill('textarea[name="answer"]', 'Player 2 answer');
  await p2Page.click('text=Отправить ответ');

  // Phase 2: Review
  await p1Page.waitForSelector('text=Оцените ответ');
  // Rate virtues
  await p1Page.click('input[name="honesty"]');
  await p1Page.fill('input[name="honesty"]', '3');
  await p1Page.click('text=Отправить оценку');

  await p2Page.fill('input[name="honesty"]', '4');
  await p2Page.click('text=Отправить оценку');

  // Phase 3: Results
  await expect(p1Page.locator('text=Результаты')).toBeVisible();
  await expect(p2Page.locator('text=Результаты')).toBeVisible();

  // Verify scores
  const p1Score = await p1Page.textContent('.player-score');
  expect(parseInt(p1Score!)).toBeGreaterThan(0);

  // Cleanup
  await player1.close();
  await player2.close();
});
```

### 4. Performance Tests

**Purpose**: Ensure application performs within acceptable limits

**Tools**: Lighthouse, k6 (load testing)

**Metrics**:
- Lighthouse Score: ≥90 (desktop), ≥85 (mobile)
- First Contentful Paint: <1.5s
- Time to Interactive: <3s
- Bundle Size: <200kB per page
- API Response: <200ms (p95)

**Sample Lighthouse CI**:

```yaml
# .github/workflows/lighthouse.yml
name: Lighthouse CI
on: [pull_request]
jobs:
  lighthouse:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm install && npm run build
      - run: npm install -g @lhci/cli
      - run: lhci autorun
```

### 5. Accessibility Tests

**Purpose**: Ensure WCAG AA compliance

**Tools**: axe-core, jest-axe, manual testing

**Coverage**: All interactive components and pages

**Sample Test**:

```typescript
// components/ui/__tests__/Button.a11y.test.tsx
import { render } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import { Button } from '../Button';

expect.extend(toHaveNoViolations);

describe('Button accessibility', () => {
  it('should not have accessibility violations', async () => {
    const { container } = render(<Button>Click me</Button>);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('has correct ARIA attributes when disabled', () => {
    const { container } = render(<Button disabled>Disabled</Button>);
    const button = container.querySelector('button');
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });
});
```

---

## Test Organization

### File Structure

```
apps/frontend/
├── components/
│   ├── ui/
│   │   ├── Button.tsx
│   │   └── __tests__/
│   │       ├── Button.test.tsx          # Unit tests
│   │       └── Button.a11y.test.tsx     # A11y tests
│   └── game-flow/
│       ├── GameFlowView.tsx
│       └── __tests__/
│           └── GameFlowView.test.tsx
├── lib/
│   ├── socket.ts
│   └── __tests__/
│       └── socket.test.ts

apps/backend/
├── services/
│   ├── roomService.ts
│   └── __tests__/
│       └── roomService.test.ts
├── routes/
│   └── __tests__/
│       └── rooms.integration.test.ts

tests/e2e/
├── room-creation.spec.ts
├── game-flow.spec.ts
├── appeal-process.spec.ts
└── mobile-gameplay.spec.ts
```

### Naming Conventions

- Unit tests: `ComponentName.test.tsx`
- Integration tests: `serviceName.integration.test.ts`
- E2E tests: `feature-name.spec.ts`
- A11y tests: `ComponentName.a11y.test.tsx`

---

## Running Tests

### Commands

```bash
# All tests
pnpm test

# Specific package
pnpm --filter frontend test
pnpm --filter backend test
pnpm --filter game-engine test

# Watch mode
pnpm --filter frontend test --watch

# Coverage
pnpm test --coverage

# E2E tests
pnpm --filter frontend test:e2e

# E2E headed (see browser)
pnpm --filter frontend test:e2e --headed

# E2E debug
pnpm --filter frontend test:e2e --debug

# Specific E2E spec
pnpm --filter frontend test:e2e tests/e2e/room-creation.spec.ts

# Lighthouse
npx lhci autorun
```

### CI/CD Integration

Tests run automatically on:
- **Pull Request**: Unit + Integration + Lint
- **Merge to main**: Unit + Integration + E2E + Lighthouse
- **Nightly**: Full suite + Performance benchmarks

---

## Test Data Management

### Fixtures

```typescript
// tests/fixtures/rooms.ts
export const mockRoom = {
  id: 'room-1',
  name: 'Test Room',
  hostId: 'user-1',
  status: 'LOBBY' as const,
  config: {
    maxPlayers: 6,
    roundLimit: 3,
    collectTimerSec: 60,
    reviewTimerSec: 60,
  },
};

export const mockPlayer = {
  id: 'player-1',
  userId: 'user-1',
  username: 'TestUser',
  role: 'PLAYER' as const,
  status: 'ACTIVE' as const,
};
```

### Test Database

```bash
# Setup test database
DATABASE_URL="file:./prisma/test.db" pnpm prisma db push

# Run tests with test DB
DATABASE_URL="file:./prisma/test.db" pnpm test
```

### Mocks

```typescript
// lib/__tests__/socket.test.ts
import { io } from 'socket.io-client';

jest.mock('socket.io-client');

const mockIo = io as jest.MockedFunction<typeof io>;

describe('socket', () => {
  it('connects to backend', () => {
    const mockSocket = {
      on: jest.fn(),
      emit: jest.fn(),
      connect: jest.fn(),
    };
    
    mockIo.mockReturnValue(mockSocket as any);
    
    // Test socket logic
  });
});
```

---

## Quality Gates

### Pre-commit

Via Husky + lint-staged:
- ✅ ESLint
- ✅ Prettier
- ✅ TypeScript type check
- ✅ Unit tests (changed files)

### Pull Request

- ✅ All tests pass
- ✅ Coverage ≥80%
- ✅ No accessibility violations
- ✅ Lighthouse ≥85 (mobile)
- ✅ Code review approval

### Merge to Main

- ✅ E2E tests pass
- ✅ Performance benchmarks meet targets
- ✅ Bundle size within limits

---

## Best Practices

### DO

- ✅ Write tests first (TDD) for complex logic
- ✅ Test behavior, not implementation
- ✅ Use descriptive test names
- ✅ Keep tests isolated (no shared state)
- ✅ Mock external dependencies
- ✅ Test error cases
- ✅ Use meaningful assertions
- ✅ Clean up after tests (afterEach, afterAll)

### DON'T

- ❌ Test trivial code (getters, setters)
- ❌ Test library code (React, lodash)
- ❌ Write brittle tests (implementation details)
- ❌ Ignore flaky tests
- ❌ Skip testing edge cases
- ❌ Have tests depend on each other

---

## Troubleshooting

### "Tests time out"

```typescript
// Increase timeout
jest.setTimeout(10000);

// Or for specific test
it('slow test', async () => {
  // ...
}, 10000);
```

### "Cannot find module '@fairpath/shared'"

```bash
# Build packages first
pnpm run build:packages
```

### "Prisma client not generated"

```bash
pnpm prisma generate
```

### "E2E tests fail on CI"

- Ensure dev servers are running
- Check ports are available
- Verify environment variables are set
- Increase timeouts for slow CI

---

## Roadmap

### Current (Phase 1)
- [x] Unit tests for UI components
- [x] Integration tests for services
- [ ] Expand E2E coverage
- [ ] Add accessibility tests

### Near Future (Phase 2)
- [ ] Visual regression tests (Percy/Chromatic)
- [ ] Load testing (k6)
- [ ] Contract testing (Pact)
- [ ] Mutation testing (Stryker)

### Long Term (Phase 3)
- [ ] Chaos engineering
- [ ] Security testing (OWASP)
- [ ] Synthetic monitoring
- [ ] A/B testing infrastructure

---

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Playwright Documentation](https://playwright.dev/docs/intro)
- [Testing Best Practices](https://testingjavascript.com/)
