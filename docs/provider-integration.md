# Provider workspace integration contract

This branch owns the **Provider** side of the CareConnect demo: handling requests that patients send to providers, updating their statuses, and making those updates visible to the patient in the same browser.

## Routing (from `prompts/`)

- Blood donation requests → **Volunteer only**.
- Medicine pickup, emergency transport, health emergency, and appointment requests → **Provider**.
- Provider status changes → reflected in the Patient workspace.
- No action contacts real responders or clinical services. For emergencies, call local emergency services.

## Shared state for the team

Use `useCareConnectState()` from `src/state/careconnectStore.ts` rather than reading localStorage directly. It preserves the existing keys, so work from other branches remains compatible:

| Key | Contents |
| --- | --- |
| `careconnect-requests` | `RequestItem[]` |
| `careconnect-appointments` | `AppointmentItem[]` |
| `careconnect-provider-capacity` | `ProviderCapacity` |

`src/types/careconnect.ts` exports the shared types, routing helpers (`isProviderRequest`, `isVolunteerRequest`), status helpers (`statusLabel`, `statusTone`), and the `HC-####` reference-ID helper.

### Canonical statuses

- Provider assistance request: `Submitted` → `In Review` → `In Progress` → `Completed`.
- Appointment: `Pending` → `Confirmed` or `Rejected` (legacy `Declined` is displayed as `Rejected`).
- Confirming an appointment generates a unique demo reference ID such as `HC-1048`.

The store listens for browser `storage` events, so changes made by another tab are reflected without a reload. This is still local demo state, not a backend or real-time multi-user sync.

## Provider module

The Provider dashboard contains two coordinated queues: appointment requests and Provider-routed assistance requests. Blood donation requests stay in the Volunteer workspace.

- `src/components/provider/ProviderDashboard.tsx` — Provider shell, appointment counts (Pending / Confirmed / Total), and confirm/reject handlers.
- `src/components/provider/ProviderAppointmentRequests.tsx` — appointment queue with Confirm / Reject (with a reason), plus Day/Date/Time/Patient/Hospital/Address details.
- `src/components/provider/ProviderRequestDesk.tsx` — medicine pickup, emergency transport, and health emergency queue with filters, four-stage progress, and Provider actions.
- `src/components/provider/ProviderRequestPage.tsx` / `ProviderRequestForm.tsx` — routed Patient request form, specialty-aware doctor dropdown, GPS auto-fill, and Google Maps preview.
- `src/components/provider/ProviderStatusStepper.tsx` — the shared `Submitted → In Review → In Progress → Completed` tracker used by both Patient and Provider.
- `src/components/provider/provider.css` and `provider-requests.css` — Provider and shared request-desk styles.

### Cooperation slots for Pervez / appointments work

`ProviderDashboard` accepts optional component slots, so `src/components/appointments/ProviderAppointments.tsx` can replace the fallback queue without editing this module:

```tsx
<ProviderDashboard
  AppointmentQueue={ProviderAppointments}
  onSwitchRole={setRole}
  onNotify={notify}
/>
```

The slot prop type is exported as `ProviderAppointmentQueueProps`:

```ts
type ProviderAppointmentQueueProps = {
  appointments: AppointmentItem[];
  onConfirm: (appointment: AppointmentItem) => void;
  onReject: (appointment: AppointmentItem) => void;
  onReopen?: (appointment: AppointmentItem) => void;
  onSwitchRole?: (role: Role) => void;
  onLoadSample?: () => void;
};
```

The appointment slot should call the supplied callbacks instead of writing localStorage itself. That keeps the patient-visible status update in one shared flow. If Pervez's component uses `Rejected` and reference IDs in the `HC-####` format, no adapter is needed.

### Patient-visible decision box

In the patient's **My requests** section, every appointment card shows a box under the doctor's name:

- **Confirmed** → day & date, time, hospital location (`appointment.hospital`), and reference ID.
- **Rejected** → the doctor's reason (`appointment.rejectionReason`, passed as the second `onReject` argument; a default reason is used if omitted).
- **Pending** → the requested day, date, time, and hospital while waiting.

## How to verify the full workflow

1. Open the Patient workspace and choose each assistance card. Medicine pickup, emergency transport, and health emergency open dedicated `#/provider/...` request pages; blood donation opens the dedicated `#/blood` page. Book an appointment too.
2. On medicine pickup, choose a doctor from the dropdown and confirm that the option shows the doctor's specialty. Use GPS auto-fill or enter an address and check the Google Maps preview.
3. Switch to Volunteer: only the blood donation request is present.
4. Switch to Provider: the three medical assistance requests and the appointment request are present; blood donation is not. The Provider navigation exposes **Patient Requests** and **Appointments** sections.
5. Use **Start review**, **Start work**, and **Mark completed** on an assistance request, then switch back to Patient and check the shared stepper and status badge in **My requests**.
6. Confirm or reject the appointment in Provider, then switch back to Patient and check the appointment row in **My requests**. Confirmation also shows an `HC-####` reference ID, while rejection shows the doctor's reason.
7. Reload the browser and confirm that requests, statuses, appointments, and the selected role persist from the shared localStorage keys.

For a quick preview, use **Load sample patient requests** in an empty provider queue. It adds clearly labelled demo records, including a blood request that is visible only to Volunteers.
