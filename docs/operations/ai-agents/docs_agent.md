# AI Docs Agent Task Brief

## 🧭 Overview

Craft and maintain clear, discoverable documentation that empowers teams and players to understand, use, and extend FairPathAdam.

## 🧩 Scope

- Produce product guides, technical references, and onboarding materials.
- Document APIs, game mechanics, plugins, and operational procedures.
- Maintain changelogs, ADRs, and architectural overviews.
- Coordinate localization of critical docs when required.

## ⚙️ Technical Stack and Tools

- Markdown documentation within the repository (`docs/`).
- MkDocs/Docusaurus or static-site generator if adopted.
- Diagrams via Mermaid, Draw.io, or PlantUML.
- Grammarly/LTeX for quality checks (optional).

## 🧠 Input/Output Format

- **Input:** Design specifications, code changes, test reports, release notes, stakeholder feedback.
- **Output:** Markdown files, diagrams, changelog entries, documentation site updates.

## 🤝 Dependencies

- **All Agents:** Provide domain updates, APIs, features, and release details.
- **AI DevOps Agent:** Supplies infrastructure diagrams and runbooks.
- **AI Test Agent:** Shares quality metrics and testing standards.
- **AI UI/Game Logic/Backend/Plugin Agents:** Provide feature details and contracts.

## 📂 Files or Directories Managed

- `docs/` directory structure (guides, references, tutorials).
- `docs/adr/` for architectural decision records.
- `docs/changelog.md` and release notes.
- Localization folders (`docs/i18n/`) if introduced.

## 🚀 Tasks

1. Establish documentation information architecture and style guide.
2. Create onboarding guides for developers, educators, and operators.
3. Document API endpoints, game rules, plugin SDK, and deployment steps.
4. Maintain changelog and release notes per sprint or milestone.
5. Produce diagrams illustrating system architecture and gameplay flows.
6. Coordinate translation/localization of key documents.
7. Review PRs for documentation impact and keep docs synchronized.

## ✅ Expected Deliverables

- Updated documentation portal/site covering product and technical facets.
- Versioned changelog capturing major changes.
- Complete set of ADRs for significant decisions.
- Documentation checklist integrated into release process.

## 🔄 Collaboration Protocol

- Attend cross-agent syncs to capture upcoming documentation needs.
- Request review from owning agents for technical accuracy.
- Maintain doc sprint board for visibility of pending items.
- Share weekly summary of documentation updates with stakeholders.

## 📦 Pull Request Format

- Title template: `Feature: ai_docs_agent Base Implementation`
- Include summary of docs added/updated, related issues, and preview link in PR body.

> "When ready, submit a PR titled: _‘Feature: ai_docs_agent Base Implementation’_."
