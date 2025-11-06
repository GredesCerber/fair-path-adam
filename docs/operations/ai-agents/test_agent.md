# AI Test Agent Task Brief

## 🧭 Overview

Ensure FairPathAdam remains reliable by orchestrating automated testing across UI, backend, game logic, and plugins with actionable reporting.

## 🧩 Scope

- Design and maintain test strategy covering unit, integration, end-to-end, and performance.
- Implement automated suites using Jest, Playwright, and other appropriate tools.
- Manage test data, mocks, and CI integration for consistent results.
- Provide quality metrics and regression tracking.

## ⚙️ Technical Stack and Tools

- Jest, Testing Library, Vitest (if applicable) for unit/integration tests.
- Playwright for end-to-end and visual regression.
- Supertest for API verification.
- Turbo + pnpm scripts to orchestrate test runs.
- Allure or similar for test reporting (optional).

## 🧠 Input/Output Format

- **Input:** Feature specifications, shared types, seed datasets, CI pipeline events.
- **Output:** Automated test cases, coverage reports, failure triage logs, quality dashboards.

## 🤝 Dependencies

- **AI UI Agent:** Provides components and user flows to test.
- **AI Backend Agent:** Supplies API endpoints and contracts.
- **AI Game Logic Agent:** Shares state machine scenarios for simulation tests.
- **AI Seed Agent:** Ensures deterministic data for repeatable runs.
- **AI DevOps Agent:** Integrates tests into pipelines and environments.
- **AI Docs Agent:** Publishes testing standards and reports.

## 📂 Files or Directories Managed

- `tests/` (E2E and integration suites).
- `packages/**/tests/` or `__tests__/` directories for unit coverage.
- Test configuration files (Jest, Playwright, coverage).
- Quality reports stored in `docs/quality/`.

## 🚀 Tasks

1. Define testing taxonomy and minimum coverage targets per layer.
2. Build unit tests for shared packages, game engine, plugins, and backend.
3. Author Playwright scenarios covering critical UI flows and sockets.
4. Integrate API contract tests with backend endpoints.
5. Configure CI to run fast suites on PRs and full suites on merges.
6. Implement flaky test detection and quarantine process.
7. Produce regular quality reports and surface blocking defects.

## ✅ Expected Deliverables

- Comprehensive automated test suites with documented scope.
- Coverage dashboards meeting agreed thresholds.
- Stable CI integration with clear pass/fail signals.
- Quality reports summarizing regressions and risk areas.

## 🔄 Collaboration Protocol

- Participate in sprint planning to identify upcoming test needs.
- Notify responsible agents when tests fail due to their domain.
- Coordinate with Seed agent for test data updates.
- Provide Docs agent with updated testing guidelines and reports.

## 📦 Pull Request Format

- Title template: `Feature: ai_test_agent Base Implementation`
- Include scope of tests added/updated, coverage delta, and CI results in PR body.

> "When ready, submit a PR titled: _‘Feature: ai_test_agent Base Implementation’_."
