# UI Component & Screen Specifications — CareConnect

Based on design layout `b_TRACK_03_·_HEALTHCAR.webp`.

---

## 1. Global Navigation Header (`HeaderNav.tsx`)
- **Branding Block:** CareConnect logo icon + Title "CareConnect: Healthcare & Human Welfare" + Subtitle "Find care, request support, and track every step in one accessible place."
- **Nav Links:** `Home` | `Services` | `Assistance` | `Community` | `Bookings` | `Role View`
- **Interactive Role Switcher:** Dropdown menu `Role: Patient ∨` | `Role: Provider ∨` in top right header. Toggling changes active view state globally.

---

## 2. Search & Filter Bar (`SearchFilterBar.tsx`)
- **Search Input:** `Search hospitals, doctors, or services`
- **Specialization Select:** `Cardiology`, `Family Medicine`, `Pediatrics`, `Orthopedics`
- **Location Select:** `Near Me`, `Central District`, `North District`, `Westside`
- **Action Button:** `Apply Filters` (Teal background `#0D9488`)

---

## 3. Core Dashboard: 3-Column Grid (`DashboardGrid.tsx`)

### Column 1: Healthcare Services & Appointment Booking (`AppointmentSection.tsx`)
- **Header:** `1. Healthcare Services & Appointment Booking`
- **Available Care List:** Hospital/Doctor cards with green availability status dots (e.g., City General Hospital | Cardiology, Lakeview Clinic | Family Medicine, Dr. Maya Patel | Cardiologist).
- **Booking Form:**
  - Service Select dropdown (`Cardiology Consultation`)
  - Doctor Select dropdown (`Dr. Maya Patel`)
  - Date & Time inputs (`18 Jun 2025`, `10:30 AM`)
  - Submit Button: `Confirm Booking` (Teal `#0D9488`)
- **Confirmation Card:** Displays green `Booking Confirmed` badge with Reference ID `HC-1048` and appointment status `Status: Confirmed - 18 Jun, 10:30 AM`.
- **Provider View Mode:** Replaces booking form with "Incoming Appointment Requests Queue" featuring `[ Confirm ]` and `[ Reject ]` buttons.

---

### Column 2: Medical Assistance & Blood Requests (`BloodAssistanceSection.tsx`)
- **Header:** `2. Medical Assistance & Blood Requests` (Subtitle: Request blood, medicines, or urgent assistance)
- **Request Form:**
  - Request Type: `Blood` | `Medicine` | `Urgent Supplies`
  - Blood Group Select: `O+`, `O-`, `A+`, `B+`, `AB+`
  - Quantity Select: `1 unit`, `2 units`
  - Location Select: `Central District`
  - Submit Button: `Submit Request` (Coral `#EF4444`)
- **Matching Donors / Providers List:** Live query output showing `Registered Blood Donor #204` (O+, Central, Available) and `Community Medicine Provider #118`.
- **4-Stage Visual Progress Stepper:**
  - `[ ✓ Submitted ]` ➔ `[ ✓ Matched ]` ➔ `[ Approved ]` ➔ `[ Delivered ]`
- **Provider View Mode:** Replaces request form with "Emergency Requests Inventory Feed" featuring a `[ Fulfill / Dispatch ]` action button.

---

### Column 3: Community Support & Assistance (`CommunitySupportSection.tsx`)
- **Header:** `3. Community Support & Volunteer Assistance` (Subtitle: Practical help for patients and families)
- **Request Form:**
  - Help Needed Select: `Hospital Transportation`, `Elderly Care`, `Medical Supplies Delivery`
  - For Input: `Elderly Parent`
  - Pickup Location Input: `Westside Home`
  - Preferred Time Input: `Tomorrow, 9:00 AM`
  - Submit Button: `Request Help` (Royal Blue `#2563EB`)
- **Active Tasks Card:** Shows accepted tasks (e.g., `Transport to City General — Volunteer Sam R. Accepted - En route`).
- **Completed Tasks Card:** Shows finished tasks (e.g., `Deliver medical supplies — Volunteer Priya K. Completed 14 Jun`).
- **Update Progress Buttons:** `Accepted` | `In Progress` | `Completed` | `Save Update` button.

---

## 4. Connection Workflow Banner (`WorkflowBanner.tsx`)
Horizontal step banner at the bottom of the dashboard:
`Find Healthcare Services` ➔ `Submit Medical or Practical Assistance` ➔ `Providers Respond` ➔ `Track Confirmation & Progress`
