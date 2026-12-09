/**
 * Shared CareConnect demo contracts.
 *
 * These types intentionally use the localStorage shapes that already existed in
 * `src/main.tsx` so Patient, Volunteer, Provider, and appointments work can be
 * merged independently. Optional fields are additive and safe for older data.
 */

export type Role = 'Patient' | 'Volunteer' | 'Provider';
export type RequestDestination = 'Volunteer' | 'Provider';
export type RequestPriority = 'Standard' | 'Urgent';
export type StatusTone = 'pending' | 'active' | 'confirmed' | 'completed' | 'rejected' | 'neutral';

export const STORAGE_KEYS = {
  requests: 'careconnect-requests',
  appointments: 'careconnect-appointments',
  capacity: 'careconnect-provider-capacity',
  doctorAvailability: 'careconnect-doctor-availability',
} as const;

export const REQUEST_STATUS = {
  NEW: 'New',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  REJECTED: 'Rejected',
} as const;

export const APPOINTMENT_STATUS = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Rejected',
  /** Phase 2: booking whose doctor was marked unavailable after it was made. */
  DISRUPTED: 'Disrupted',
} as const;

export const PROVIDER_REQUEST_TYPES = [
  'Health emergency',
] as const;

/** Medicine pickup is handled by volunteers, not providers. */
export const VOLUNTEER_REQUEST_TYPES = [
  'Prescription medicine pickup',
] as const;

export const BLOOD_REQUEST_TYPES = ['Blood donation request'] as const;

export const DEFAULT_PROVIDER_CAPACITY: ProviderCapacity = {
  consultationSlots: 8,
  erWaitMinutes: 25,
  acceptingConsultations: true,
};

export type RequestItem = {
  id: string;
  type: string;
  destination: RequestDestination;
  details: string;
  location: string;
  message: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  handledAt?: string;
  providerNote?: string;
  patientName?: string;
  priority?: RequestPriority;
  /** Optional GPS coordinates captured with the assistance request. */
  lat?: number;
  lng?: number;
};

export type AppointmentItem = {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  status: string;
  /** Hospital / clinic name shown to the patient once confirmed. */
  hospital?: string;
  /** Street address of the hospital / clinic, shown once confirmed. */
  address?: string;
  /** Doctor's reason for not accepting, shown to the patient when rejected. */
  rejectionReason?: string;
  referenceId?: string;
  createdAt?: string;
  updatedAt?: string;
  handledAt?: string;
  providerNote?: string;
  patientName?: string;
  /** Provider-side reschedule note ("Rescheduled from Dr. X · Dec 9, 10:30 AM"). */
  rescheduleNote?: string;
};

export type ProviderCapacity = {
  consultationSlots: number;
  erWaitMinutes: number;
  acceptingConsultations: boolean;
  updatedAt?: string;
};

function clean(value: string): string {
  return value.trim().toLowerCase();
}

function matchesKnownType(type: string, knownType: string): boolean {
  const a = clean(type);
  const b = clean(knownType);
  return Boolean(a && b) && (a === b || a.includes(b) || b.includes(a));
}

/** Blood donation is always a Volunteer request, even if older data has a bad destination. */
export function isBloodDonationRequest(request: RequestItem): boolean {
  // A volunteer supply task (medicine pickup) is never a blood request.
  if (isVolunteerSupplyRequest(request)) return false;
  if (PROVIDER_REQUEST_TYPES.some((type) => matchesKnownType(request.type, type))) return false;
  const text = `${request.type} ${request.details}`;
  if (/blood|donor|donation/i.test(text)) return true;
  return request.destination === 'Volunteer';
}

/** Medicine pickup — routed to volunteers, handled with the volunteer stepper. */
export function isVolunteerSupplyRequest(request: RequestItem): boolean {
  return VOLUNTEER_REQUEST_TYPES.some((type) => matchesKnownType(request.type, type));
}

export function isProviderRequest(request: RequestItem): boolean {
  // Volunteer work (blood + medicine pickup) never lands in the provider desk.
  if (isVolunteerRequest(request) || isVolunteerSupplyRequest(request)) return false;
  return (
    request.destination === 'Provider' ||
    PROVIDER_REQUEST_TYPES.some((type) => matchesKnownType(request.type, type))
  );
}

export function isVolunteerRequest(request: RequestItem): boolean {
  return isBloodDonationRequest(request) || isVolunteerSupplyRequest(request);
}

/** Health-emergency calls: routed to Providers, but volunteers can respond too. */
export function isHealthEmergencyRequest(request: RequestItem): boolean {
  if (isBloodDonationRequest(request)) return false;
  return /health emergency|emergency|urgent/i.test(`${request.type} ${request.details}`);
}

/** Requests a volunteer can act on: blood donation or a health emergency call-out. */
export function isVolunteerActionableRequest(request: RequestItem): boolean {
  return isVolunteerRequest(request) || isHealthEmergencyRequest(request);
}

export const VOLUNTEER_RESPONSE_STATUSES = ['Responding', 'Responded', 'Completed'] as const;
export type VolunteerResponseStatus = (typeof VOLUNTEER_RESPONSE_STATUSES)[number];

export function isUrgentRequest(request: RequestItem): boolean {
  return (
    request.priority === 'Urgent' ||
    /emergency|ambulance|urgent/i.test(`${request.type} ${request.details} ${request.message}`)
  );
}

/** Accepts legacy values written by earlier teammate branches. */
export function normalizeRequestStatus(status?: string): string {
  const value = (status || REQUEST_STATUS.NEW).trim();
  if (clean(value) === 'accepted') return REQUEST_STATUS.IN_PROGRESS;
  if (clean(value) === 'declined') return REQUEST_STATUS.REJECTED;
  return value;
}

/** `Declined` was the original appointment label; the shared contract is `Rejected`. */
export function normalizeAppointmentStatus(status?: string): string {
  const value = (status || APPOINTMENT_STATUS.PENDING).trim();
  if (clean(value) === 'declined') return APPOINTMENT_STATUS.REJECTED;
  if (clean(value) === 'disrupted') return APPOINTMENT_STATUS.DISRUPTED;
  return value;
}

export function statusLabel(status?: string): string {
  return normalizeAppointmentStatus(normalizeRequestStatus(status)) || 'Unknown';
}

export function statusTone(status?: string): StatusTone {
  const value = clean(statusLabel(status));
  if (value === 'disrupted') return 'rejected';
  if (value === 'new' || value === 'pending') return 'pending';
  if (value === 'in progress' || value === 'in review' || value === 'accepted') return 'active';
  if (value === 'confirmed') return 'confirmed';
  if (value === 'completed') return 'completed';
  if (value === 'rejected' || value === 'declined' || value === 'cancelled' || value === 'canceled') return 'rejected';
  return 'neutral';
}

export function formatWhen(value?: string): string {
  if (!value) return 'Time not recorded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Time not recorded';
  return date.toLocaleString('en', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Weekday label (e.g. "Wednesday") for an appointment date string, if parseable. */
export function appointmentDay(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en', { weekday: 'long' });
}

/** Known CareConnect demo hospitals, keyed by doctor name and hospital name. */
export const HOSPITAL_DIRECTORY: Record<string, { hospital: string; address: string }> = {
  'dr. sarah mitchell': { hospital: 'Green Valley Hospital', address: 'Green Valley Road, Koregaon Park, Pune – 411001' },
  'green valley hospital': { hospital: 'Green Valley Hospital', address: 'Green Valley Road, Koregaon Park, Pune – 411001' },
  'dr. james wilson': { hospital: 'Kenisha Medical Center', address: 'FC Road, Shivajinagar, Pune – 411005' },
  'kenisha medical center': { hospital: 'Kenisha Medical Center', address: 'FC Road, Shivajinagar, Pune – 411005' },
  'dr. emily chen': { hospital: 'SA Bayath Clinic', address: 'Baner Road, Baner, Pune – 411045' },
  'sa bayath clinic': { hospital: 'SA Bayath Clinic', address: 'Baner Road, Baner, Pune – 411045' },
};

/** Resolves hospital + address for an appointment, filling gaps for older saved bookings. */
export function appointmentPlace(appointment: Pick<AppointmentItem, 'doctor' | 'hospital' | 'address'>): { hospital: string; address: string } {
  const byDoctor = HOSPITAL_DIRECTORY[(appointment.doctor || '').trim().toLowerCase()];
  const byHospital = HOSPITAL_DIRECTORY[(appointment.hospital || '').trim().toLowerCase()];
  const known = byDoctor || byHospital;
  return {
    hospital: appointment.hospital || known?.hospital || 'Hospital location will be shared on confirmation',
    address: appointment.address || known?.address || 'Address will be shared on confirmation',
  };
}

/** Default reason used when a doctor rejects without typing one. */
export const DEFAULT_REJECTION_REASON =
  'The doctor is unavailable for the selected slot. Please choose another date or doctor.';

/* ---------- Doctor directory & Phase 2 availability ---------- */

/** Shared doctor directory — the same doctors the Patient books with and the Provider manages. */
export type DoctorProfile = {
  id: string;
  name: string;
  specialty: string;
  hospital: string;
  address: string;
  experience: string;
  image: string;
  rating: string;
  color: string;
};

export const DOCTOR_DIRECTORY: DoctorProfile[] = [
  { id: 'dr-sarah-mitchell', name: 'Dr. Sarah Mitchell', specialty: 'Cardiology', hospital: 'Green Valley Hospital', address: 'Green Valley Road, Koregaon Park, Pune – 411001', experience: '12 years experience', image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&h=400&fit=crop&crop=faces', rating: '4.9', color: '#dcefeb' },
  { id: 'dr-james-wilson', name: 'Dr. James Wilson', specialty: 'General Medicine', hospital: 'Kenisha Medical Center', address: 'FC Road, Shivajinagar, Pune – 411005', experience: '10 years experience', image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=400&fit=crop&crop=faces', rating: '4.8', color: '#e4eee9' },
  { id: 'dr-emily-chen', name: 'Dr. Emily Chen', specialty: 'Pediatrics', hospital: 'SA Bayath Clinic', address: 'Baner Road, Baner, Pune – 411045', experience: '8 years experience', image: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=400&h=400&fit=crop&crop=faces', rating: '4.9', color: '#f2eae0' },
  { id: 'dr-priya-sharma', name: 'Dr. Priya Sharma', specialty: 'Dermatology', hospital: 'Green Valley Hospital', address: 'Green Valley Road, Koregaon Park, Pune – 411001', experience: '9 years experience', image: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=400&h=400&fit=crop&crop=faces', rating: '4.8', color: '#e8f0e4' },
  { id: 'dr-michael-brown', name: 'Dr. Michael Brown', specialty: 'Orthopedics', hospital: 'Kenisha Medical Center', address: 'FC Road, Shivajinagar, Pune – 411005', experience: '14 years experience', image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&h=400&fit=crop&crop=faces', rating: '4.7', color: '#e6ecf5' },
  { id: 'dr-anita-desai', name: 'Dr. Anita Desai', specialty: 'Neurology', hospital: 'SA Bayath Clinic', address: 'Baner Road, Baner, Pune – 411045', experience: '11 years experience', image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&h=400&fit=crop&crop=faces', rating: '4.9', color: '#f0e8f5' },
];

/** Availability map keyed by doctor name (appointments reference doctors by name). Missing = available. */
export type DoctorAvailability = Record<string, boolean>;

export function isDoctorAvailable(availability: DoctorAvailability | undefined, doctorName: string): boolean {
  return availability?.[doctorName] !== false;
}

export function availableDoctorCount(availability: DoctorAvailability | undefined): number {
  return DOCTOR_DIRECTORY.filter((doctor) => isDoctorAvailable(availability, doctor.name)).length;
}

/** Active bookings (Pending or Confirmed) that a doctor's unavailability would disrupt. */
export function activeAppointmentsForDoctor(appointments: AppointmentItem[], doctorName: string): AppointmentItem[] {
  return appointments.filter(
    (appointment) =>
      appointment.doctor === doctorName &&
      (normalizeAppointmentStatus(appointment.status) === APPOINTMENT_STATUS.PENDING ||
        normalizeAppointmentStatus(appointment.status) === APPOINTMENT_STATUS.CONFIRMED),
  );
}

export function disruptedAppointmentCount(appointments: AppointmentItem[]): number {
  return appointments.filter(
    (appointment) => normalizeAppointmentStatus(appointment.status) === APPOINTMENT_STATUS.DISRUPTED,
  ).length;
}

export function formatShortDate(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function shortRequestType(type: string): string {
  if (/medicine|prescription|pill/i.test(type)) return 'Medicine pickup';
  if (/health emergency|urgent/i.test(type)) return 'Health emergency';
  return type;
}

export function requestIconKind(type: string): 'medicine' | 'emergency' | 'general' {
  if (/medicine|prescription|pill/i.test(type)) return 'medicine';
  if (/emergency|urgent/i.test(type)) return 'emergency';
  return 'general';
}

/** Keeps the HC-1048 style IDs from Pervez's assignment unique in this browser. */
export function nextReferenceId(appointments: AppointmentItem[], current?: string): string {
  if (current && /^HC-\d+$/.test(current)) return current;
  let highest = 1047;
  for (const appointment of appointments) {
    const match = /^HC-(\d+)$/.exec(appointment.referenceId || '');
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `HC-${highest + 1}`;
}

export function initialsFor(name: string): string {
  return name
    .replace(/^dr\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}
