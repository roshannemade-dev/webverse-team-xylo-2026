# WebVerse '26 Phase 2 Challenge Specification: Track 03 Healthcare & Human Welfare

## 1. Executive Context & Challenge Overview

The **WebVerse '26 Hackathon** introduces a progressive evaluation model divided into two distinct phases across its core tracks. While **Phase 1** established the foundational operational capabilities for **Track 03 (Healthcare & Human Welfare)**—specifically Healthcare Services & Appointment Booking, Medical Assistance & Blood Requests, and Community Support & Volunteer Assistance—**Phase 2** introduces high-stress simulated emergency scenarios designed to test system adaptability, state integrity, exception handling, and administrative visibility.

This specification provides an exhaustive breakdown of the **Phase 2 Confidential Surprise Requirement** and the **Doomsday UI Challenge ("Wakanda Medical Response System")** for Track 03, tailored directly to the architecture of Team Xylo's codebase (`roshannemade-dev/webverse-team-xylo-2026`).

---

## 2. Phase 2 Confidential Surprise: Unexpected Doctor Unavailability

### 2.1 Problem Scenario
In real-world healthcare environments, scheduled healthcare providers may face sudden emergencies, illness, or urgent reassignments, leaving previously booked patient consultations disrupted. The Phase 2 Confidential Surprise evaluates how gracefully the application handles this critical exception without losing state consistency, double-booking resources, or abandoning patient care journeys.

### 2.2 Functional Requirements & Workflow

The application must implement an end-to-end, multi-perspective workflow across the **Provider** and **Patient** roles:

#### Step 1: Provider-Initiated Unavailability
* **Action:** An authorized healthcare provider (e.g., clinic administrator or doctor) marks a specific healthcare professional as **"Unavailable"** in the system via a single-action toggle or button in the Provider View.
* **State Change:** The target doctor's availability flag (`isAvailable`) flips from `true` to `false`.

#### Step 2: Automated Status Disruption & Notification
* **State Processing:** The global application state scans all active bookings assigned to the newly unavailable doctor.
* **Status Shift:** Any booking in a `Pending` or `Confirmed` state for that doctor is automatically flagged as **`Disrupted`** (or `Needs Reschedule`).
* **In-App Patient Alert:** Affected patients receive an prominent in-app notification banner or card in their Patient View highlighting the disruption (e.g., *"Urgent: Dr. Maya Patel is unavailable for your scheduled appointment. Please select a replacement slot."*).

#### Step 3: Patient Rescheduling & Old Booking Discard
* **Action:** The patient clicks a **`[ Reschedule Appointment ]`** action directly on their disrupted booking card.
* **Selection:** The patient selects a new available doctor or time slot from the active provider directory.
* **Resolution:** Upon confirming the new slot, the system creates a new valid booking (`Confirmed`) and completely discards or archives the old disrupted booking without retaining duplicate active slots.
* **Counter Sync:** The administrative count of disrupted appointments dynamically decrements back to baseline.

---

## 3. Doomsday UI Challenge: Wakanda Medical Response System

### 3.1 Overview & Purpose
The Doomsday UI Challenge requires a high-level administrative command dashboard—titled the **Wakanda Medical Response System**—that synthesizes key healthcare metrics across the platform into a unified status header/panel. It provides real-time oversight of system capacity, pending emergencies, active disruptions, and community volunteer readiness.

### 3.2 Key Administrative Indicators

The Wakanda Command Bar must display four live-updating quantitative indicators:

| Indicator Name | Description | Source Feature Module | Trigger Condition / Alert State |
| :--- | :--- | :--- | :--- |
| **Available Healthcare Professionals** | Total count of doctors and clinics currently active and marked `isAvailable: true`. | Module 1 (Appointments) | Decrements when a doctor is marked unavailable. |
| **Disrupted Appointments Count** | Total active patient bookings currently affected by doctor unavailability. | Module 1 (Appointments) | **Highlights in Red Alert** when `count > 0` requiring admin attention. Drops when rescheduled. |
| **Pending Medical Assistance Requests** | Active emergency blood or supply requests awaiting donor/provider response. | Module 2 (Medical Assistance) | Increments on patient submission; decrements on donor fulfillment. |
| **Available Volunteers** | Total registered peer donors and community volunteers ready for dispatch. | Module 3 (Community Support) | Increments as volunteers register or complete active tasks. |

### 3.3 Minimum Demonstration Checklist for Judges
To pass judge evaluation, the team must execute a live demonstration showing:
1. **Initial Baseline:** The Wakanda Command Bar shows `0` Disrupted Appointments and active available doctors.
2. **Provider Disruption:** In Provider View, click **`[ Mark Dr. Maya Patel Unavailable ]`**.
3. **Real-time Jump:** The Wakanda Command Bar immediately highlights `Disrupted Appointments: 1` in red alert status.
4. **Patient Reschedule:** Switch to Patient View, locate the disrupted booking, click **`[ Reschedule ]`**, and select an available slot with *Dr. Vance*.
5. **Clean Resolution:** The old disrupted slot is cleanly replaced, and the Wakanda Command Bar updates `Disrupted Appointments` back to `0`.

---

## 4. Technical Architecture & React State Schema

To implement this feature in Team Xylo's **Vite + React + TypeScript** repository (`webverse-team-xylo-2026`), the global state store (`src/context/AppContext.tsx`) must be extended with the following TypeScript interfaces and state handlers:

```typescript
// --- Data Schemas ---

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  location: string;
  isAvailable: boolean; // Flag for Phase 2 unavailability
}

export interface Appointment {
  id: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  time: string;
  status: 'Pending' | 'Confirmed' | 'Disrupted' | 'Rejected';
  refId: string;
}

// --- AppContext State Interface ---

export interface AppContextType {
  currentRole: 'patient' | 'provider' | 'volunteer';
  doctors: Doctor[];
  appointments: Appointment[];
  
  // Handlers
  setRole: (role: 'patient' | 'provider' | 'volunteer') => void;
  toggleDoctorAvailability: (doctorId: string) => void;
  rescheduleAppointment: (appointmentId: string, newDoctorId: string, newDate: string, newTime: string) => void;
  
  // Computed Administrative Metrics for Wakanda Command System
  availableDoctorCount: number;
  disruptedAppointmentCount: number;
  pendingBloodRequestCount: number;
  availableVolunteerCount: number;
}
```

### State Handler Implementation Logic
```typescript
const toggleDoctorAvailability = (doctorId: string) => {
  setDoctors(prev => prev.map(doc => 
    doc.id === doctorId ? { ...doc, isAvailable: !doc.isAvailable } : doc
  ));

  // Automatically disrupt active bookings for this doctor
  setAppointments(prev => prev.map(apt => {
    if (apt.doctorId === doctorId && (apt.status === 'Confirmed' || apt.status === 'Pending')) {
      return { ...apt, status: 'Disrupted' };
    }
    return apt;
  }));
};

const rescheduleAppointment = (appointmentId: string, newDoctorId: string, newDate: string, newTime: string) => {
  const targetDoc = doctors.find(d => d.id === newDoctorId);
  setAppointments(prev => prev.map(apt => {
    if (apt.id === appointmentId) {
      return {
        ...apt,
        doctorId: newDoctorId,
        doctorName: targetDoc ? targetDoc.name : apt.doctorName,
        date: newDate,
        time: newTime,
        status: 'Confirmed'
      };
    }
    return apt;
  }));
};
```

---

## 5. Emergency 1-Hour Implementation Roadmap

| Time Window | Assigned Developer | Target Component / File | Task Objective |
| :--- | :--- | :--- | :--- |
| **00:00 – 00:15** | **Lead (`roshannemade-dev`)** | `src/context/AppContext.tsx`<br>`src/components/WakandaHeader.tsx` | • Add `isAvailable` and state functions to `AppContext.tsx`.<br>• Build the top **Wakanda Medical Response System** metric bar displaying real-time counts. |
| **00:15 – 00:35** | **Pervez (`agent/appointments-booking`)** | `src/components/appointments/ProviderAppointments.tsx`<br>`src/components/appointments/PatientAppointments.tsx` | • Add **`[ Mark Unavailable ]`** button next to doctors in Provider View.<br>• Render red **`Disrupted` Alert Card** and **`[ Reschedule ]`** modal in Patient View. |
| **00:35 – 00:50** | **Rehan (`agent/blood-volunteer-assistance`)** | `src/components/assistance/VolunteerDashboard.tsx` | • Connect pending blood request and active volunteer counts to the global state for the Wakanda Command Bar. |
| **00:50 – 01:00** | **All Team Members** | Local Preview (`npm run dev`) | • Run full judge demonstration sequence across all 3 roles.<br>• Submit detailed PRs to `main` with commit explanations. |

---

## 6. Strict Repository & Git Directives

1. **Feature Branch Isolation:** All developments for Phase 2 must remain on assigned `agent/` branches (`agent/ui-shell-state`, `agent/appointments-booking`, `agent/blood-volunteer-assistance`).
2. **Exhaustive PR Descriptions:** Every Pull Request targeted at `main` **must include a detailed description** explaining:
   * Summary of Phase 2 surprise/Doomsday features added.
   * Technical breakdown of state changes in `AppContext.tsx` and modified components.
   * Proof of successful rescheduling and Wakanda counter update.
3. **Push Freeze:** No commits or branch merges into `main` are permitted without explicit approval from team lead `roshannemade-dev`.
