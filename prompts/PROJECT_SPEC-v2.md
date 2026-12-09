# CareConnect — Project Specification & Repository Overview (v2)

## 1. Hackathon Context & Core Idea

- **Event:** WebVerse 2026 Hackathon
- **Track:** Track 03 — Healthcare & Human Welfare
- **Project Name:** CareConnect
- **Team Name:** Team Xylo (`roshannemade-dev`, Pervez, Rehan)
- **Repository:** `roshannemade-dev/webverse-team-xylo-2026`

### Core Concept
CareConnect is a unified healthcare and emergency coordination platform designed to bridge the gap between **Patients** and **Healthcare Providers** (clinics, hospitals, blood banks). 

Rather than requiring heavy login barriers or separate applications, CareConnect features an instant **Header Role Switcher (`Patient` ↔ `Provider`)**. Patient actions—such as requesting doctor slots or submitting emergency blood requests—instantly flow into Provider management feeds for real-time review, confirmation, and status updates.

---

## 2. Directory & Specification Files Overview

Below is the detailed breakdown of all specification files in the repository:

* **`PROJECT_SPEC.md`**: High-level project identity, core healthcare vision, specification directory map, and mandatory Git/PR governance policies.
* **`/prompts/00_master_instructions.md`**: Universal execution guidelines for human collaborators and automated AI agents working across isolated branches.
* **`/prompts/01_system_architecture.md`**: Fullstack architecture, Next.js state management blueprint, TypeScript interfaces, and client-side role state synchronization.
* **`/prompts/02_component_specs.md`**: Visual design specifications, 3-column dashboard grid layout (Teal, Coral, Royal Blue), top role navigation bar, and component hierarchy matching the CareConnect design mockup.
* **`/prompts/03_task_roadmap.md`**: Phase-by-phase development roadmap, team task split for `roshannemade-dev` (lead), Pervez, and Rehan, and judging demo readiness checklist.

---

## 3. Strict Git, Pull Request & Push Directives

### ⚠️ Mandatory Pull Request (PR) Requirements
Every Pull Request targeting the protected `main` branch **MUST contain a full, exhaustive explanation of the commit in detail**, including:
1. **Summary & Rationale:** Clear explanation of what was built or changed and why.
2. **File Changes:** Complete list of modified, added, or deleted files.
3. **Behavior & State Impact:** How the change affects UI components, role state, or data loops.
4. **Verification:** Testing steps performed to ensure no regression or breaking changes.

### 🚫 Strict Push Authorization Freeze
* **DO NOT PUSH OR MERGE ANYTHING TO `main` UNTIL EXPLICITLY ASKED.**
* All code development must occur exclusively on isolated feature branches prefixed with `agent/` (e.g., `agent/ui-shell-state`, `agent/appointments-booking`, `agent/emergency-blood-requests`).
* No branch pushes to remote `main` or PR merges are permitted without direct, explicit command from `roshannemade-dev`.
