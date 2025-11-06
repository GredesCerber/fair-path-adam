# Documentation Changelog

This file tracks major changes to the documentation structure and organization.

## 2025-11-05 - Documentation Reorganization

**Author**: GitHub Copilot  
**Scope**: Complete restructuring of `docs/` directory for improved navigation and consistency

### Summary

Reorganized documentation into clear purpose-based sections with consistent naming conventions:

- Files: `snake_case.md`
- Directories: `kebab-case`
- Dates: `YYYY_MM_DD` format

### Changes Made

#### New Directory Structure

- **Created `gameplay/`**: Game mechanics and card management documentation
- **Created `operations/`**: Development operations, AI agents, and task tracking
- **Created `operations/ai-agents/`**: Specialized AI agent instructions
- **Created `changelog/`**: Historical documentation and audit reports

#### Files Moved

**To `gameplay/`:**

- `concept/CARD_MANAGER.md` → `gameplay/card_manager.md`
- `concept/CARD_MANAGER_SUMMARY.md` → `gameplay/card_manager_summary.md`
- `concept/CARD_MANAGER_UI.md` → `gameplay/card_manager_ui.md`
- `concept/inbox.md` → `gameplay/game_mechanics.md`

**To `operations/ai-agents/`:**

- `ai_tasks/ai_backend_agent.md` → `operations/ai-agents/backend_agent.md`
- `ai_tasks/ai_devops_agent.md` → `operations/ai-agents/devops_agent.md`
- `ai_tasks/ai_docs_agent.md` → `operations/ai-agents/docs_agent.md`
- `ai_tasks/ai_game_logic_agent.md` → `operations/ai-agents/game_logic_agent.md`
- `ai_tasks/ai_plugin_agent.md` → `operations/ai-agents/plugin_agent.md`
- `ai_tasks/ai_seed_agent.md` → `operations/ai-agents/seed_agent.md`
- `ai_tasks/ai_test_agent.md` → `operations/ai-agents/test_agent.md`
- `ai_tasks/ai_ui_agent.md` → `operations/ai-agents/ui_agent.md`

**To `operations/`:**

- `ai_tasks/contributors_task.md` → `operations/contributors.md`
- `ai_tasks/game_implementation_microtasks.md` → `operations/game_implementation_tasks.md`
- `backlog/backend_auth.md` → `operations/backend_auth_backlog.md`
- `backlog/frontend_lobby.md` → `operations/frontend_lobby_backlog.md`

**To `changelog/`:**

- `history/2025-11-04-audit.md` → `changelog/2025_11_04_audit.md`
- `history/changelog-session-2025-10-30.md` → `changelog/2025_10_30_session.md`
- `history/README.md` → `changelog/README.md` (updated)

#### Files Removed

- `docs/audit_2025-11-04.md` - Duplicate of file in changelog/ (removed)

#### Directories Removed

- `ai_tasks/` - Reorganized into `operations/ai-agents/`
- `backlog/` - Merged into `operations/`
- `history/` - Renamed to `changelog/`

#### Existing Structure Preserved

- `api/` - REST and Socket.IO documentation (unchanged)
- `architecture/` - Architecture and design documents (unchanged)
- `concept/` - Retained for future game concept ideas

### New Documentation

- `gameplay/README.md` - Gameplay documentation index
- `operations/README.md` - Operations documentation index
- `changelog/README.md` - Updated archive index
- `docs/CHANGELOG.md` - This file

### Links Updated

- Fixed broken CARD_MANAGER references in `docs/README.md`
- Updated all relative links to match new structure
- Updated section references in main documentation index

### Rationale

**Problems Addressed:**

1. CARD_MANAGER files referenced incorrectly in main README
2. Duplicate audit file in both root and history/
3. Inconsistent naming conventions across files
4. Unclear organization of operational vs. gameplay documentation
5. Scattered task and backlog files

**Benefits:**

- Clear separation of concerns (gameplay vs. operations vs. API vs. architecture)
- Consistent naming makes files easier to find and reference
- Improved navigation through section README files
- Reduced duplication and confusion
- Better alignment with repository custom instructions

### Migration Notes

If you have bookmarks to old documentation paths, update them according to the mapping above. All internal links within documentation have been updated to reflect the new structure.

---

For current active tasks and development priorities, see [next_steps.md](next_steps.md).
