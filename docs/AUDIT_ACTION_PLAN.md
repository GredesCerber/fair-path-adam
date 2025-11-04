# Audit Action Plan — Immediate Steps

**Date**: November 4, 2025  
**Full Report**: [docs/audit_2025-11-04.md](./audit_2025-11-04.md)  
**Status**: ❌ Build currently FAILING - requires immediate action

---

## 🔥 STOP - Critical Security Issue

### .env File Committed to Git Repository

**Issue**: The `.env` file containing secrets is committed to git history.

**Evidence**:
```bash
$ git show HEAD:.env
JWT_SECRET="change-me"
NEXTAUTH_SECRET="change-me-too"
# ... and other secrets
```

**Root Cause**: `.gitignore` line 13 has `!.env.*` which ALLOWS .env files instead of ignoring them.

**Immediate Actions Required**:

1. **DO NOT USE DEFAULT SECRETS IN PRODUCTION**
2. **Check if production uses these secrets** - if yes, rotate immediately
3. **Fix .gitignore**:
   ```bash
   # Edit .gitignore line 13
   # Change: !.env.*
   # To:     .env
   ```

4. **Remove .env from git history** (coordinate with team):
   ```bash
   # Option 1: BFG Repo-Cleaner (recommended)
   bfg --delete-files .env
   git reflog expire --expire=now --all
   git gc --prune=now --aggressive
   
   # Option 2: git filter-branch
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all
   ```

5. **Force push** (⚠️ requires team coordination):
   ```bash
   git push origin --force --all
   git push origin --force --tags
   ```

6. **All team members must re-clone** after cleanup

---

## 🔴 Critical Build Blockers (Must Fix to Continue Development)

### 1. Frontend Build Failure - Chat Component

**Error**:
```
./components/Chat.tsx:23:21
Type error: Argument of type '"chat:message"' is not assignable to parameter
```

**Quick Fix Option A** - Remove Chat (Recommended for now):
```bash
# Chat is marked as @todo and not used in production
git rm apps/frontend/components/Chat.tsx
```

**Proper Fix Option B** - Implement Chat Properly:
1. Add to `packages/shared/src/types/socket.ts`:
   ```typescript
   export interface ClientToServerEvents {
     // ... existing events
     'chat:send': (payload: { roomId: string; text: string }, ack?: SocketAck) => void;
   }
   
   export interface ServerToClientEvents {
     // ... existing events
     'chat:message': (payload: { 
       id: string; 
       author: string; 
       text: string; 
       timestamp: string 
     }) => void;
   }
   ```

2. Implement backend handler in `apps/backend/src/socket/server.ts`
3. Update `Chat.tsx` to use proper types

**Time**: 15 min (remove) or 2-3 hours (implement)

---

### 2. Missing Seed File

**Error**: `pnpm db:seed` fails because `prisma/seed.ts` doesn't exist

**Fix**: Create seed file based on existing data

```typescript
// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import seedCards from './data/cards.seed.json';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');
  
  // Seed cards with translations
  for (const cardData of seedCards) {
    await prisma.card.upsert({
      where: { key: cardData.key },
      update: {},
      create: {
        key: cardData.key,
        category: cardData.category,
        difficulty: cardData.difficulty,
        impactHonesty: cardData.impactHonesty,
        impactFairness: cardData.impactFairness,
        impactResponsibility: cardData.impactResponsibility,
        tags: cardData.tags.join(','),
        translations: {
          create: cardData.translations.map(t => ({
            locale: t.locale,
            title: t.title,
            body: t.body,
          })),
        },
      },
    });
  }
  
  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

**Time**: 1-2 hours

---

### 3. Game Engine Test Failures

**Error**: Tests expect old Card structure with `title` and `choices` properties

**Fix**: Update tests to use new Card + CardTranslation structure

```typescript
// packages/game-engine/tests/gameEngine.test.ts
// OLD:
const testCard = {
  id: 'card-1',
  title: 'Test Card',  // ❌ doesn't exist
  choices: [...]       // ❌ doesn't exist
};

// NEW:
const testCard = {
  id: 'card-1',
  key: 'test-card',
  category: 'HONESTY',
  translations: [
    { locale: 'ru', title: 'Тестовая карточка', body: '...' }
  ],
  // choices are now separate Choice entities
};
```

**Time**: 2-3 hours

---

## ✅ Quick Wins (High Impact, Low Effort)

### 1. Add Database Indexes (30 min)

```prisma
// prisma/schema.prisma
model Message {
  // ... existing fields
  @@index([createdAt])  // Add this
}

model Vote {
  // ... existing fields
  @@index([createdAt])  // Add this
}
```

Then run: `pnpm prisma db push`

---

### 2. Fix React Hook Warnings (1 hour)

```tsx
// apps/frontend/pages/admin/cards.tsx:93
useEffect(() => {
  loadCards();
}, [loadCards]); // Add loadCards to dependencies

// Or wrap loadCards in useCallback:
const loadCards = useCallback(async () => {
  // ... existing code
}, [/* dependencies */]);
```

---

## 📋 Validation Checklist

After applying fixes, verify:

```bash
# 1. Security
[ ] .env removed from git history
[ ] .gitignore updated (line 13)
[ ] Production secrets rotated
[ ] Team notified to re-clone

# 2. Build
[ ] pnpm install          # No errors
[ ] pnpm build            # Should pass
[ ] pnpm lint             # Should pass (warnings OK)

# 3. Database
[ ] pnpm prisma db push   # Creates schema
[ ] pnpm db:seed          # Seeds successfully

# 4. Tests
[ ] pnpm test             # All tests pass
[ ] pnpm --filter game-engine test  # Passes

# 5. Development
[ ] pnpm dev:all          # Both servers start
[ ] Visit http://localhost:3000     # Frontend loads
[ ] Create room           # Works
[ ] Join room             # Works
[ ] Start game            # No crashes
```

---

## 📊 Progress Tracking

Update this as you complete items:

- [ ] **Security**: .env removed from git
- [ ] **Build**: Chat component fixed/removed
- [ ] **Build**: Seed file created
- [ ] **Build**: Game engine tests fixed
- [ ] **Quality**: Database indexes added
- [ ] **Quality**: React warnings fixed
- [ ] **Docs**: README updated after seed fix

---

## 🎯 Next Steps After Critical Fixes

Once build is working again, prioritize:

1. **Week 1**: Complete all Critical fixes above
2. **Week 2**: Add input validation (Zod schemas)
3. **Week 3**: Start roomService refactoring
4. **Week 4**: Improve test coverage

See [full audit report](./audit_2025-11-04.md) for complete recommendations.

---

## 🆘 Need Help?

If you encounter issues:

1. Check the full audit: [docs/audit_2025-11-04.md](./audit_2025-11-04.md)
2. Review previous audit: [docs/repo_audit_2025-10-27.md](./repo_audit_2025-10-27.md)
3. Check task tracker: [docs/next_steps.md](./next_steps.md)
4. Consult setup guide: [docs/SETUP.md](./SETUP.md)

**Important**: Focus on Critical issues first. The build must work before addressing other improvements.
