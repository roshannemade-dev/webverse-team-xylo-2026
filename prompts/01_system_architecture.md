# CareConnect — System Architecture

## Current implementation
- React + TypeScript with Vite, CSS and Lucide icons.
- Three roles: `Patient`, `Volunteer`, and `Provider`; a role selector changes the visible workspace without authentication.
- Requests and appointment requests are stored in browser localStorage so demo state survives reloads in the same browser. This is local demo state, not real-time multi-user synchronization or secure storage.

## Data flow
1. A patient submits a blood donation request (blood type, location, message). It appears only in the Volunteer inbox.
2. A patient submits medicine pickup (medicine, doctor, location, message), emergency transport (type, location, message), or health emergency (location, message). It appears only in the Provider inbox.
3. A patient requests a doctor appointment. It appears in the Provider appointment list.
4. Volunteers and providers can update request statuses; providers can confirm or decline appointments. Patient views reflect updates in the same browser.

## Future production architecture
Introduce authenticated, authorized accounts, a backend and persistent database, server-side routing and access controls, secure medical record handling, notifications, auditing, and integrations only after appropriate clinical and security review. Real emergency dispatch and live tracking are not implemented.
