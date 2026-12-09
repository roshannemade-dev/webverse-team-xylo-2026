# System Architecture Specification — CareConnect

## 1. Technical Stack
- **Framework:** Next.js (App Router, Client Components for dynamic dashboard, Server Actions for data handlers)
- **State Management:** React Context API (`CareConnectContext`) providing instant reactive state updates across UI components.
- **Styling Engine:** Tailwind CSS + Lucide Icons
- **Type Safety:** TypeScript (`src/types/careconnect.ts`)

---

## 2. Core Data Models & TypeScript Interfaces

```typescript
// Role Types
export type UserRole = 'patient' | 'provider';

// 1. Healthcare Appointment Model
export interface Appointment {
  id: string; // e.g., "HC-1048"
  patientName: string;
  facilityName: string; // "City General Hospital", "Lakeview Clinic"
  specialization: string; // "Cardiology", "Family Medicine"
  doctorName: string; // "Dr. Maya Patel"
  date: string; // "18 Jun 2025"
  time: string; // "10:30 AM"
  status: 'pending' | 'confirmed' | 'rejected';
}

// 2. Medical & Blood Request Model
export interface BloodRequest {
  id: string; // e.g., "MA-207"
  patientName: string;
  requestType: 'Blood' | 'Medicine' | 'Urgent Assistance';
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  quantity: string; // "1 unit"
  location: string; // "Central District"
  status: 'submitted' | 'matched' | 'approved' | 'delivered';
  matchedDonor?: string; // "Registered Blood Donor #204"
}

// 3. Community Support Task Model
export interface CommunityTask {
  id: string; // e.g., "CS-301"
  patientName: string;
  helpNeeded: string; // "Hospital Transportation", "Elderly Care"
  forWho: string; // "Elderly Parent"
  pickupLocation: string; // "Westside Home"
  preferredTime: string; // "Tomorrow, 9:00 AM"
  assignedTo?: string; // "Volunteer Sam R."
  status: 'accepted' | 'in_progress' | 'completed';
  updatedDate?: string;
}
```

---

## 3. Global Context & State Flow (`CareConnectContext`)

```typescript
interface CareConnectState {
  currentRole: UserRole;
  setRole: (role: UserRole) => void;
  appointments: Appointment[];
  bloodRequests: BloodRequest[];
  communityTasks: CommunityTask[];
  
  // Actions
  bookAppointment: (data: Omit<Appointment, 'id' | 'status'>) => void;
  updateAppointmentStatus: (id: string, status: Appointment['status']) => void;
  
  submitBloodRequest: (data: Omit<BloodRequest, 'id' | 'status'>) => void;
  updateBloodStatus: (id: string, status: BloodRequest['status']) => void;
  
  submitCommunityTask: (data: Omit<CommunityTask, 'id' | 'status'>) => void;
  updateTaskStatus: (id: string, status: CommunityTask['status']) => void;
}
```

---

## 4. Pre-Seeded Sample Data
To ensure instant, impressive judge demos:
- Pre-seed 3 active appointments with statuses (`HC-1048` confirmed).
- Pre-seed 2 matched blood requests (`MA-207` in `Matched` stage).
- Pre-seed 2 community tasks (`CS-301` active with volunteer assigned).
