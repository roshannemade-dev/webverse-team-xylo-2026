# MVP Roadmap & Task Assignments — CareConnect

## Phase 1: Repository Foundation & Specs (Completed)
- [x] Configure repository protection rules on `main`.
- [x] Create `PROJECT_SPEC.md` and `/prompts/` specification directory.
- [x] Lock in CareConnect design theme and 3-column architecture.

---

## Phase 2: Core Task Distribution Across Team

### Teammate 1 (Lead / You): UI Shell & Role Switcher
- **Branch:** `agent/ui-shell-state`
- **Tasks:**
  - [ ] Initialize Next.js project layout and Tailwind CSS configuration.
  - [ ] Implement `HeaderNav.tsx` with branding and `RoleSelector` dropdown (`Patient` vs `Provider`).
  - [ ] Implement `CareConnectContext.tsx` with pre-seeded mock data (doctors, blood donors, requests).
  - [ ] Build responsive 3-column layout grid shell (`DashboardGrid.tsx`).

### Pervez: Healthcare Services & Appointment Booking Module
- **Branch:** `agent/appointments-booking`
- **Tasks:**
  - [ ] Implement `SearchFilterBar.tsx` (doctor specialty & location filters).
  - [ ] Build `AppointmentSection.tsx` (doctor directory list + slot booking form).
  - [ ] Build Provider View for appointments (incoming queue with `Confirm` & `Reject` buttons).
  - [ ] Implement `Booking Confirmed` badge renderer with Reference ID (e.g., `HC-1048`).

### Rehan: Emergency Blood Requests & Community Support Module
- **Branch:** `agent/emergency-blood-requests`
- **Tasks:**
  - [ ] Build `BloodAssistanceSection.tsx` (blood/medicine request form with blood group selector).
  - [ ] Implement matching donor list component and 4-stage progress stepper (`Submitted` ➔ `Matched` ➔ `Approved` ➔ `Delivered`).
  - [ ] Build `CommunitySupportSection.tsx` (transportation/elderly help form and task board).
  - [ ] Implement `WorkflowBanner.tsx` connected flow banner.

### AI Agents (`agent/...` automated branches)
- **Branch:** `agent/specs-and-helpers`
- **Tasks:**
  - [ ] Draft TypeScript interfaces in `src/types/careconnect.ts`.
  - [ ] Implement mock seed data generators in `src/data/mockData.ts`.
  - [ ] Add unit helpers for status badge styling.

---

## Phase 3: Integration & Pitch Polish
- [ ] Connect components to `CareConnectContext` for real-time state sync.
- [ ] Verify 30-second judge demo workflow (Patient Submit ➔ Provider Confirm ➔ Patient Status Update).
- [ ] Submit PRs to `roshannemade-dev` for final merge into `main`.
