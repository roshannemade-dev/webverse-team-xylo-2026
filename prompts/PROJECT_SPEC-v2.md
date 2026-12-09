# CareConnect — Project Specification

CareConnect is a healthcare and community welfare platform concept for the WebVerse 2026 hackathon, Team Xylo. The current deliverable is a front-end demonstration of three role-specific experiences.

## Roles and routing
- **Patient:** discover doctors, request appointments, request blood donation or medical assistance, and view request status.
- **Volunteer:** receive and manage **blood donation requests only**.
- **Provider:** receive and manage medicine pickup, emergency transport, health emergency, and appointment requests. Blood requests are not routed here.

A visible role switcher makes it possible to demonstrate the entire workflow in one browser. Requests and statuses are stored locally in that browser, not sent to real people or services. The demo is not a substitute for emergency services or medical advice.

## Repository specification map
- `00_master_instructions.md` — shared product and safety directives.
- `01_system_architecture.md` — implementation and routing data flow.
- `02_component_specs.md` — dashboard and component requirements.
- `03_task_roadmap.md` — current demo scope and future work.

Production readiness requires authenticated roles, secure backend storage, real integrations, clinical review, and appropriate security and privacy controls.
