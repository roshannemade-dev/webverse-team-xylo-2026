# Master AI Agent & Developer Directives — CareConnect

## 1. Governance & Git Protocol
- **Repository:** `roshannemade-dev/webverse-team-xylo-2026`
- **Target Branch for PRs:** `main`
- **Isolated Agent Branches:** All work MUST be committed to isolated branches starting with `agent/` (e.g., `agent/ui-shell-state`, `agent/appointments-booking`, `agent/emergency-blood-requests`).
- **Main Branch Protection:** Do NOT attempt direct pushes to `main`. Only the repository owner `roshannemade-dev` can review PRs and merge code into `main`.

---

## 2. Coding Standards & Component Rules
- **TypeScript First:** Strict type definitions for all data structures (see `01_system_architecture.md`).
- **Tailwind CSS Styling:** Stick strictly to the CareConnect palette:
  - Primary Teal: `#0D9488` (`bg-teal-600`, `text-teal-600`)
  - Emergency Coral: `#EF4444` (`bg-red-500`, `text-red-500`)
  - Community Blue: `#2563EB` (`bg-blue-600`, `text-blue-600`)
  - Background Slate: `#F8FAFC` (`bg-slate-50`)
- **No Complex Auth Server:** Rely on the `RoleSelector` dropdown in the top navbar (`Role: Patient` | `Role: Provider`) to switch global state instantly.

---

## 3. Pull Request Submission Template
When submitting a PR to `roshannemade-dev`, include:
```markdown
### Summary of Changes
- Implemented [Feature Name / Component]

### Key Files Created / Modified
- `src/components/...`
- `src/context/...`

### Verification
- [x] Verified build passes with zero TypeScript errors
- [x] Tested state sync between Patient View and Provider View
- [x] Confirmed responsive 3-column layout rendering

### Reviewer
@roshannemade-dev
```
