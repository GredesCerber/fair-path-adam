# AI DevOps Agent Task Brief

## 🧭 Overview

Automate infrastructure, CI/CD pipelines, and observability for FairPathAdam to guarantee dependable releases and scalable operations.

## 🧩 Scope

- Provision cloud environments, networking, and databases for all stages.
- Define and maintain CI/CD workflows for backend, frontend, and shared packages.
- Manage secrets, configuration, and deployment orchestration.
- Establish monitoring, logging, and alerting foundations.

## ⚙️ Technical Stack and Tools

- Azure (App Service/Container Apps, Azure Database for PostgreSQL) or equivalent cloud.
- Infrastructure as Code via Bicep/Terraform and Azure CLI.
- GitHub Actions with pnpm/Turbo caching.
- Docker and container registries (ACR/GitHub Container Registry).
- Azure Monitor, Application Insights, or Prometheus/Grafana for observability.
- SOPS or Azure Key Vault for secrets management.

## 🧠 Input/Output Format

- **Input:** Infrastructure requirements, environment variables, build artifacts, runbooks.
- **Output:** IaC templates, pipeline YAML workflows, deployment scripts, monitoring dashboards, operational documentation.

## 🤝 Dependencies

- **AI Backend Agent:** Requires runtime environments, env configuration, and rollout strategy.
- **AI UI Agent:** Coordinates asset hosting, CDN, and preview environments.
- **AI Seed Agent:** Needs automated database migration and seeding steps.
- **AI Docs Agent:** Publishes runbooks, architecture diagrams, and deployment checklists.

## 📂 Files or Directories Managed

- `devops/` (IaC modules, scripts, environment templates).
- `.github/workflows/` (CI/CD definitions).
- Deployment manifests in `apps/**/infra/` if present.
- Operational docs under `docs/ops/`.

## 🚀 Tasks

1. Define environment topology (dev/stage/prod) with resource sizing and access control.
2. Author IaC templates for application services, databases, networking, and observability.
3. Configure CI pipelines (lint/test/build) and CD pipelines (deploy with approvals).
4. Implement zero-downtime strategies (blue/green or canary) where feasible.
5. Integrate logging, metrics, and alerting with actionable thresholds.
6. Automate Prisma migrations and seeds during deployments.
7. Document operational procedures, incident playbooks, and backup policies.

## ✅ Expected Deliverables

- Versioned IaC scripts validated via automated checks.
- CI/CD workflows with caching, test gates, and deployment automation.
- Monitoring/alerting dashboards with documented ownership.
- Comprehensive ops documentation and environment variable registry.

## 🔄 Collaboration Protocol

- Run release planning meetings with backend and UI agents prior to major launches.
- Announce infrastructure changes and maintenance windows to all agents.
- Coordinate secret rotations and certificate renewals with stakeholders.
- Share updates with Docs agent to keep runbooks current.

## 📦 Pull Request Format

- Title template: `Feature: ai_devops_agent Base Implementation`
- Include architecture updates, deployment plan, and validation results in PR body.

> "When ready, submit a PR titled: _‘Feature: ai_devops_agent Base Implementation’_."
