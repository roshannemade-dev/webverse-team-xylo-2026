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
} as const;

export const PROVIDER_REQUEST_TYPES = [
  'Prescription medicine pickup',
  'Emergency transport',
  'Health emergency',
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
  const text = `${request.type} ${request.details}`;
  if (/blood|donor|donation/i.test(text)) return true;
  if (PROVIDER_REQUEST_TYPES.some((type) => matchesKnownType(request.type, type))) return false;
  return request.destination === 'Volunteer';
}

export function isProviderRequest(request: RequestItem): boolean {
  if (isBloodDonationRequest(request)) return false;
  return (
    request.destination === 'Provider' ||
    PROVIDER_REQUEST_TYPES.some((type) => matchesKnownType(request.type, type))
  );
}

export function isVolunteerRequest(request: RequestItem): boolean {
  return isBloodDonationRequest(request);
}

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
  return value;
}

export function statusLabel(status?: string): string {
  return normalizeAppointmentStatus(normalizeRequestStatus(status)) || 'Unknown';
}

export function statusTone(status?: string): StatusTone {
  const value = clean(statusLabel(status));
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

export function formatShortDate(value: string): string {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function shortRequestType(type: string): string {
  if (/medicine|prescription|pill/i.test(type)) return 'Medicine pickup';
  if (/transport|ambulance/i.test(type)) return 'Emergency transport';
  if (/health emergency|urgent/i.test(type)) return 'Health emergency';
  return type;
}

export function requestIconKind(type: string): 'medicine' | 'transport' | 'emergency' | 'general' {
  if (/medicine|prescription|pill/i.test(type)) return 'medicine';
  if (/transport|ambulance/i.test(type)) return 'transport';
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
