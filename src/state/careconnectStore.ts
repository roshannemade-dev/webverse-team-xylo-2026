import { useSyncExternalStore } from 'react';
import {
  APPOINTMENT_STATUS,
  DEFAULT_PROVIDER_CAPACITY,
  REQUEST_STATUS,
  STORAGE_KEYS,
  isDoctorAvailable,
  normalizeAppointmentStatus,
  normalizeRequestStatus,
  nextReferenceId,
  type AppointmentItem,
  type DoctorAvailability,
  type ProviderCapacity,
  type RequestDestination,
  type RequestItem,
} from '../types/careconnect';

export type CareConnectSnapshot = {
  requests: RequestItem[];
  appointments: AppointmentItem[];
  capacity: ProviderCapacity;
  /** Phase 2: per-doctor availability flags, keyed by doctor name. Missing = available. */
  doctorAvailability: DoctorAvailability;
};

type StorageName = keyof typeof STORAGE_KEYS;

const hasWindow = typeof window !== 'undefined';
const observedKeys = new Set<string>(Object.values(STORAGE_KEYS));

export function createDemoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readStorage(key: string): unknown {
  if (!hasWindow) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: unknown): void {
  if (!hasWindow) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Demo state still works in memory if storage is unavailable or full.
  }
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

function asDestination(value: unknown): RequestDestination {
  return value === 'Volunteer' ? 'Volunteer' : 'Provider';
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function normalizeRequest(value: unknown): RequestItem | null {
  const item = asRecord(value);
  if (!item) return null;
  const id = asString(item.id);
  if (!id) return null;
  const priority = item.priority === 'Urgent' || item.priority === 'Standard' ? item.priority : undefined;
  return {
    id,
    type: asString(item.type, 'Patient request'),
    destination: asDestination(item.destination),
    details: asString(item.details, 'Health support'),
    location: asString(item.location),
    message: asString(item.message),
    status: asString(item.status, REQUEST_STATUS.NEW),
    createdAt: optionalString(item.createdAt),
    updatedAt: optionalString(item.updatedAt),
    handledAt: optionalString(item.handledAt),
    providerNote: optionalString(item.providerNote),
    patientName: optionalString(item.patientName),
    priority,
    lat: typeof item.lat === 'number' && Number.isFinite(item.lat) ? item.lat : undefined,
    lng: typeof item.lng === 'number' && Number.isFinite(item.lng) ? item.lng : undefined,
    attachmentName: optionalString(item.attachmentName),
    attachmentType: optionalString(item.attachmentType),
    attachmentData: optionalString(item.attachmentData),
    acceptedBy: optionalString(item.acceptedBy),
    acceptedAt: optionalString(item.acceptedAt),
  };
}

function normalizeAppointment(value: unknown): AppointmentItem | null {
  const item = asRecord(value);
  if (!item) return null;
  const id = asString(item.id);
  if (!id) return null;
  return {
    id,
    doctor: asString(item.doctor, 'Doctor'),
    specialty: asString(item.specialty, 'General Medicine'),
    date: asString(item.date, 'Date to be arranged'),
    time: asString(item.time, 'Time to be arranged'),
    status: asString(item.status, APPOINTMENT_STATUS.PENDING),
    hospital: optionalString(item.hospital),
    address: optionalString(item.address),
    rejectionReason: optionalString(item.rejectionReason),
    referenceId: optionalString(item.referenceId),
    createdAt: optionalString(item.createdAt),
    updatedAt: optionalString(item.updatedAt),
    handledAt: optionalString(item.handledAt),
    providerNote: optionalString(item.providerNote),
    patientName: optionalString(item.patientName),
    rescheduleNote: optionalString(item.rescheduleNote),
  };
}

function normalizeCapacity(value: unknown): ProviderCapacity {
  const item = asRecord(value) || {};
  return {
    consultationSlots: clampNumber(item.consultationSlots, DEFAULT_PROVIDER_CAPACITY.consultationSlots, 0, 60),
    erWaitMinutes: clampNumber(item.erWaitMinutes, DEFAULT_PROVIDER_CAPACITY.erWaitMinutes, 0, 240),
    acceptingConsultations:
      typeof item.acceptingConsultations === 'boolean'
        ? item.acceptingConsultations
        : DEFAULT_PROVIDER_CAPACITY.acceptingConsultations,
    updatedAt: optionalString(item.updatedAt),
  };
}

function normalizeDoctorAvailability(value: unknown): DoctorAvailability {
  const item = asRecord(value);
  if (!item) return {};
  const availability: DoctorAvailability = {};
  for (const [name, flag] of Object.entries(item)) {
    if (typeof flag === 'boolean' && name.trim()) availability[name] = flag;
  }
  return availability;
}

function normalizeList<T>(key: string, normalize: (value: unknown) => T | null): T[] {
  const value = readStorage(key);
  if (!Array.isArray(value)) return [];
  return value.map(normalize).filter((item): item is T => item !== null);
}

function readSnapshot(): CareConnectSnapshot {
  return {
    requests: normalizeList<RequestItem>(STORAGE_KEYS.requests, normalizeRequest),
    appointments: normalizeList<AppointmentItem>(STORAGE_KEYS.appointments, normalizeAppointment),
    capacity: normalizeCapacity(readStorage(STORAGE_KEYS.capacity)),
    doctorAvailability: normalizeDoctorAvailability(readStorage(STORAGE_KEYS.doctorAvailability)),
  };
}

let snapshot: CareConnectSnapshot = readSnapshot();
const listeners = new Set<() => void>();
let storageListenerAttached = false;

function emit(): void {
  listeners.forEach((listener) => listener());
}

function handleStorage(event: StorageEvent): void {
  if (event.key === null || observedKeys.has(event.key)) {
    snapshot = readSnapshot();
    emit();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (hasWindow && !storageListenerAttached) {
    window.addEventListener('storage', handleStorage);
    storageListenerAttached = true;
  }
  return () => {
    listeners.delete(listener);
    if (hasWindow && listeners.size === 0 && storageListenerAttached) {
      window.removeEventListener('storage', handleStorage);
      storageListenerAttached = false;
    }
  };
}

function getSnapshot(): CareConnectSnapshot {
  return snapshot;
}

function persist(names: StorageName[]): void {
  for (const name of names) {
    if (name === 'requests') writeStorage(STORAGE_KEYS.requests, snapshot.requests);
    if (name === 'appointments') writeStorage(STORAGE_KEYS.appointments, snapshot.appointments);
    if (name === 'capacity') writeStorage(STORAGE_KEYS.capacity, snapshot.capacity);
    if (name === 'doctorAvailability') writeStorage(STORAGE_KEYS.doctorAvailability, snapshot.doctorAvailability);
  }
}

function commit(partial: Partial<CareConnectSnapshot>, names: StorageName[]): void {
  snapshot = { ...snapshot, ...partial };
  persist(names);
  emit();
}

/** Use this hook in any role workspace; all writes are reflected in the same browser. */
export function useCareConnectState(): CareConnectSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function replaceRequests(items: RequestItem[]): void {
  commit({ requests: items.map(normalizeRequest).filter((item): item is RequestItem => item !== null) }, ['requests']);
}

export function replaceAppointments(items: AppointmentItem[]): void {
  commit(
    { appointments: items.map(normalizeAppointment).filter((item): item is AppointmentItem => item !== null) },
    ['appointments'],
  );
}

export function addRequest(request: RequestItem): void {
  const normalized = normalizeRequest({
    ...request,
    createdAt: request.createdAt || new Date().toISOString(),
  });
  if (!normalized) return;
  commit({ requests: [normalized, ...snapshot.requests] }, ['requests']);
}

export function addAppointment(appointment: AppointmentItem): void {
  const normalized = normalizeAppointment({
    ...appointment,
    createdAt: appointment.createdAt || new Date().toISOString(),
  });
  if (!normalized) return;
  commit({ appointments: [normalized, ...snapshot.appointments] }, ['appointments']);
}

export function patchRequest(id: string, patch: Partial<RequestItem>): void {
  const requests = snapshot.requests.map((request) => {
    if (request.id !== id) return request;
    return (
      normalizeRequest({
        ...request,
        ...patch,
        id: request.id,
        updatedAt: new Date().toISOString(),
      }) || request
    );
  });
  commit({ requests }, ['requests']);
}

/** Remove a single assistance request (medicine pickup, emergency, etc.). */
export function removeRequest(id: string): void {
  const requests = snapshot.requests.filter((request) => request.id !== id);
  if (requests.length !== snapshot.requests.length) commit({ requests }, ['requests']);
}

/** Remove every completed assistance request. Returns how many were removed. */
export function clearCompletedRequests(): number {
  const requests = snapshot.requests.filter(
    (request) => normalizeRequestStatus(request.status) !== REQUEST_STATUS.COMPLETED,
  );
  const removed = snapshot.requests.length - requests.length;
  if (removed > 0) commit({ requests }, ['requests']);
  return removed;
}

export function patchAppointment(id: string, patch: Partial<AppointmentItem>): void {
  const appointments = snapshot.appointments.map((appointment) => {
    if (appointment.id !== id) return appointment;
    return (
      normalizeAppointment({
        ...appointment,
        ...patch,
        id: appointment.id,
        updatedAt: new Date().toISOString(),
      }) || appointment
    );
  });
  commit({ appointments }, ['appointments']);
}

/**
 * Volunteer accepts a patient request: a health-emergency call-out or a
 * medicine pickup. First responder wins; the patient, provider desk and
 * Wakanda command bar all update from the same store.
 */
export function acceptVolunteerRequest(
  requestId: string,
  volunteerName: string,
): boolean {
  const target = snapshot.requests.find((request) => request.id === requestId);
  if (!target || target.acceptedBy) return false;
  const now = new Date().toISOString();
  patchRequest(requestId, {
    status: REQUEST_STATUS.IN_PROGRESS,
    providerNote: `Accepted by ${volunteerName} — ${requestKindLabel(target)}`,
    acceptedBy: volunteerName,
    acceptedAt: now,
    handledAt: now,
  });
  return true;
}

function requestKindLabel(request: RequestItem): string {
  return /medicine|prescription|pharmacy|pickup|pill/i.test(`${request.type} ${request.details}`)
    ? 'collecting and delivering the medicine now.'
    : 'responding to the patient now.';
}

/** Backwards-compatible alias used by the emergency call-out panel. */
export function acceptVolunteerEmergency(requestId: string, volunteerName: string): boolean {
  return acceptVolunteerRequest(requestId, volunteerName);
}

/** Mark a volunteer-accepted request (pickup or emergency) as completed. */
export function completeVolunteerRequest(requestId: string): void {
  patchRequest(requestId, {
    status: REQUEST_STATUS.COMPLETED,
    handledAt: new Date().toISOString(),
  });
}

/** Backwards-compatible alias. */
export function completeVolunteerEmergency(requestId: string): void {
  completeVolunteerRequest(requestId);
}

export function patchCapacity(patch: Partial<ProviderCapacity>): void {
  commit(
    {
      capacity: normalizeCapacity({
        ...snapshot.capacity,
        ...patch,
        updatedAt: new Date().toISOString(),
      }),
    },
    ['capacity'],
  );
}

export function resetProviderCapacity(): void {
  commit({ capacity: { ...DEFAULT_PROVIDER_CAPACITY, updatedAt: new Date().toISOString() } }, ['capacity']);
}

/* ---------- Phase 2: doctor unavailability & rescheduling ---------- */

/**
 * Flip a doctor's availability flag. When a doctor is marked unavailable, every
 * active booking (Pending or Confirmed) for that doctor is automatically
 * flagged `Disrupted` so patients can reschedule. Marking a doctor available
 * again does not auto-restore disrupted bookings — the patient reschedules.
 * Returns the number of appointments disrupted by this toggle.
 */
export function toggleDoctorAvailability(doctorName: string): { available: boolean; disruptedCount: number } {
  const name = doctorName.trim();
  if (!name) return { available: true, disruptedCount: 0 };
  const available = !isDoctorAvailable(snapshot.doctorAvailability, name);
  const doctorAvailability = { ...snapshot.doctorAvailability, [name]: available };

  let disruptedCount = 0;
  const appointments = available
    ? snapshot.appointments
    : snapshot.appointments.map((appointment) => {
        const status = normalizeAppointmentStatus(appointment.status);
        if (
          appointment.doctor === name &&
          (status === APPOINTMENT_STATUS.PENDING || status === APPOINTMENT_STATUS.CONFIRMED)
        ) {
          disruptedCount += 1;
          return normalizeAppointment({
            ...appointment,
            status: APPOINTMENT_STATUS.DISRUPTED,
            handledAt: new Date().toISOString(),
          }) || appointment;
        }
        return appointment;
      });

  commit({ doctorAvailability, appointments }, ['doctorAvailability', 'appointments']);
  return { available, disruptedCount };
}

/**
 * Provider-side reschedule: works on ANY appointment status (Pending, Confirmed,
 * Rejected, Disrupted) at any time. Moves it to the chosen doctor/date/time,
 * marks it Confirmed with a reference ID, and keeps a human-readable note of the
 * original slot so the patient can see what changed.
 */
export function providerRescheduleAppointment(
  appointmentId: string,
  next: { doctor: string; specialty: string; hospital: string; address: string; date: string; time: string },
): boolean {
  const target = snapshot.appointments.find((appointment) => appointment.id === appointmentId);
  if (!target) return false;
  const movedFrom = `Rescheduled from ${target.doctor} · ${target.date} · ${target.time}`;
  const appointments = snapshot.appointments.map((appointment) => {
    if (appointment.id !== appointmentId) return appointment;
    const referenceId =
      appointment.referenceId && /^HC-\d+$/.test(appointment.referenceId)
        ? appointment.referenceId
        : nextReferenceId(snapshot.appointments);
    return (
      normalizeAppointment({
        ...appointment,
        doctor: next.doctor,
        specialty: next.specialty,
        hospital: next.hospital,
        address: next.address,
        date: next.date,
        time: next.time,
        status: APPOINTMENT_STATUS.CONFIRMED,
        referenceId,
        rejectionReason: undefined,
        providerNote: undefined,
        rescheduleNote: movedFrom,
        handledAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }) || appointment
    );
  });
  commit({ appointments }, ['appointments']);
  return true;
}

/**
 * Move a disrupted appointment to a new doctor/date/time. The old disrupted
 * slot is replaced in place (no duplicate active bookings) and the new booking
 * is Confirmed, which drops the disrupted counter back to baseline.
 */
export function rescheduleAppointment(
  appointmentId: string,
  next: { doctor: string; specialty: string; hospital: string; address: string; date: string; time: string },
): boolean {
  const target = snapshot.appointments.find((appointment) => appointment.id === appointmentId);
  if (!target) return false;
  const appointments = snapshot.appointments.map((appointment) => {
    if (appointment.id !== appointmentId) return appointment;
    return (
      normalizeAppointment({
        ...appointment,
        doctor: next.doctor,
        specialty: next.specialty,
        hospital: next.hospital,
        address: next.address,
        date: next.date,
        time: next.time,
        status: APPOINTMENT_STATUS.CONFIRMED,
        referenceId: nextReferenceId(snapshot.appointments, appointment.referenceId),
        rejectionReason: undefined,
        providerNote: undefined,
        rescheduleNote: `Rescheduled from ${target.doctor} · ${target.date} · ${target.time}`,
        handledAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }) || appointment
    );
  });
  commit({ appointments }, ['appointments']);
  return true;
}

/** Adds clearly labelled examples so a reviewer can exercise the queues immediately. */
export function seedProviderDemo(): { requestsAdded: number; appointmentsAdded: number } {
  const now = Date.now();
  const tomorrow = new Date(now + 24 * 60 * 60 * 1000).toLocaleDateString('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const sampleRequests: RequestItem[] = [
    {
      id: 'demo-medicine-pickup',
      type: 'Prescription medicine pickup',
      destination: 'Provider',
      details: 'Repeat prescription · Green Valley Clinic',
      location: 'Green Valley, Pune',
      message: 'Demo request: please help collect a repeat prescription this afternoon.',
      status: REQUEST_STATUS.NEW,
      createdAt: new Date(now - 18 * 60 * 1000).toISOString(),
      patientName: 'Alex Morgan (demo)',
      priority: 'Standard',
    },
    {
      id: 'demo-health-emergency',
      type: 'Health emergency',
      destination: 'Provider',
      details: 'Urgent health support',
      location: 'Baner, Pune',
      message: 'Urgent symptoms reported through the CareConnect request desk.',
      status: REQUEST_STATUS.IN_PROGRESS,
      createdAt: new Date(now - 75 * 60 * 1000).toISOString(),
      patientName: 'Alex Morgan (demo)',
      priority: 'Urgent',
      providerNote: 'Urgent case — prioritise this request.',
    },
    {
      id: 'demo-blood-donation',
      type: 'Blood donation request',
      destination: 'Volunteer',
      details: 'O+',
      location: 'Aundh, Pune',
      message: 'Demo request routed to the Volunteer dashboard only.',
      status: REQUEST_STATUS.NEW,
      createdAt: new Date(now - 90 * 60 * 1000).toISOString(),
      patientName: 'Alex Morgan (demo)',
    },
  ];

  const sampleAppointment: AppointmentItem = {
    id: 'demo-appointment-request',
    doctor: 'Dr. Emily Chen',
    specialty: 'Pediatrics',
    hospital: 'SA Bayath Clinic',
    address: 'Baner Road, Baner, Pune – 411045',
    date: tomorrow,
    time: '10:30 AM',
    status: APPOINTMENT_STATUS.PENDING,
    createdAt: new Date(now - 30 * 60 * 1000).toISOString(),
    patientName: 'Alex Morgan (demo)',
  };

  const requestIds = new Set(snapshot.requests.map((request) => request.id));
  const appointmentIds = new Set(snapshot.appointments.map((appointment) => appointment.id));
  const newRequests = sampleRequests
    .filter((request) => !requestIds.has(request.id))
    .map((request) => normalizeRequest(request))
    .filter((request): request is RequestItem => request !== null);
  const newAppointments = appointmentIds.has(sampleAppointment.id)
    ? []
    : [normalizeAppointment(sampleAppointment)].filter(
        (appointment): appointment is AppointmentItem => appointment !== null,
      );

  if (newRequests.length || newAppointments.length) {
    commit(
      {
        requests: [...newRequests, ...snapshot.requests],
        appointments: [...newAppointments, ...snapshot.appointments],
      },
      ['requests', 'appointments'],
    );
  }

  return { requestsAdded: newRequests.length, appointmentsAdded: newAppointments.length };
}
