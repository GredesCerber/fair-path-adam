# AI UI Agent Task Brief

## 🧭 Overview

Deliver a cohesive, accessible, and engaging user interface for FairPathAdam across web and shared UI packages while maintaining alignment with product vision and game mechanics.

## 🧩 Scope

- Build and refine Next.js pages, layouts, and components for the multiplayer experience.
- Maintain the shared UI package for reusable visual elements.
- Ensure responsive design, localization readiness, and accessibility compliance.

## ⚙️ Technical Stack and Tools

- Next.js 14 with the App Router
- React 18, TypeScript, Tailwind CSS
- Storybook (optional) for component previews
- next-i18next for localization
- ESLint, Prettier, Playwright for quality checks

## 🧠 Input/Output Format

- **Input:** UX specifications, shared design tokens, game state contracts from `@fairpath/shared`, API responses from backend.
- **Output:** Implemented pages and components, stories/docs for UI elements, updated TypeScript types, accessibility notes.

## 🤝 Dependencies

- **AI Game Logic Agent:** Receives state shape definitions and event flows.
- **AI Backend Agent:** Consumes REST/Socket endpoints for live data.
- **AI Docs Agent:** Shares UI guidelines and changelogs.

## 📂 Files or Directories Managed

- `apps/frontend/` (Next.js app)
- `packages/ui/` (shared UI library)
- `packages/shared/src/ui` (if additional tokens/types are needed)
- Associated Storybook or documentation assets under `docs/ui/`

## 🚀 Tasks

1. Audit existing UI components and identify gaps for MVP screens.
2. Implement layout shell, navigation, and theming primitives.
3. Build core pages: onboarding, lobby, room management, gameplay, results.
4. Integrate sockets and API calls for real-time updates.
5. Add localization hooks and sample translations.
6. Ensure accessibility (ARIA roles, keyboard support, semantic HTML).
7. Write visual regression and end-to-end tests for critical flows.
8. Document component usage and theming guidelines.

## ✅ Expected Deliverables

- Pixel-consistent responsive pages and components.
- Accessible UI verified with automated checks.
- Storybook (or equivalent) coverage of reusable UI primitives.
- Passing Playwright smoke suite for main user journeys.

## 🔄 Collaboration Protocol

- Coordinate weekly with backend and game-logic agents on schema or state changes.
- Use shared Slack/Teams channel for design review pings and hand-offs.
- Open design review issues before major UI shifts; tag dependent agents.
- Provide changelog entries for Docs agent after each significant merge.

## 📦 Pull Request Format

- Title template: `Feature: ai_ui_agent Base Implementation`
- Description should include screenshots, accessibility checklist, and linked tickets.

> "When ready, submit a PR titled: _‘Feature: ai_ui_agent Base Implementation’_."
