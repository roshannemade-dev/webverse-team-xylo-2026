# CareConnect — Master Instructions

CareConnect is a healthcare and community welfare demo with three distinct workspaces: Patient, Volunteer, and Provider. Use a clearly visible role switcher; no authentication is implemented in the current UI.

## Routing rules
- Patient blood donation requests go **only to the Volunteer dashboard**.
- Patient medicine pickup, emergency transport, and health emergency requests go **only to the Provider dashboard**.
- Patient appointment requests go to the Provider dashboard.
- Volunteer and Provider actions update the status visible to the patient. These rules describe a demo workflow, not real dispatch.

## UI and safety
Use the CareConnect teal, coral, and blue palette, responsive layouts, accessible labels and keyboard interactions. Never imply a demo request contacts real responders. For urgent situations, advise calling local emergency services. Symptom checking, video calls, medical records, and other future features must not be represented as working clinical services.

## Implementation
The current implementation is a React, TypeScript, and Vite front end with Lucide icons and CSS. Demo data is kept in browser localStorage; it is not a backend, shared between devices, secure medical storage, or a production notification system. See the architecture and component specifications for details.
