// CareConnect — Emergency Blood Requests & Volunteer Assistance (demo store)
// Demo state only: everything lives in this browser's localStorage. It is not a
// backend, not shared between devices, and no real donor/volunteer is contacted.
// Storage starts EMPTY and is filled only through the UI — no dummy/sample data.

import { useEffect, useState } from 'react';

/* ---------- Blood request types & stages ---------- */

export const BLOOD_STAGES = [
  'Submitted',
  'Matched',
  'Approved',
  'Delivered / Fulfilled',
] as const;

export type BloodStage = (typeof BLOOD_STAGES)[number];
export type BloodUrgency = 'Normal' | 'CRITICAL';

export type BloodRequest = {
  id: string;
  /** Display name of the patient. Locally created requests belong to "You". */
  patientName: string;
  /** True when the request was created in this browser (patient is this user). */
  mine: boolean;
  bloodGroup: string;
  units: number;
  hospital: string;
  distanceKm: number;
  urgency: BloodUrgency;
  message: string;
  status: BloodStage;
  createdAt: number;
  /** Optional Google Maps coordinates captured in the form. */
  lat?: number;
  lng?: number;
  /* ---------- Emergency transport (hospital destination + live patient location) ---------- */
  /** Hospital name typed by the patient. */
  hospitalName?: string;
  /** Responding volunteer has an ambulance and will take the patient to hospitalName. */
  ambulanceRequest?: boolean;
  /** Volunteer (from VOLUNTEER_ROSTER) who accepted the transport. */
  acceptedBy?: string;
  acceptedAt?: number;
  /** Patient's live location coordinates, refreshed while sharing. */
  liveLat?: number;
  liveLng?: number;
  /** Reading for liveLat/liveLng. */
  liveUpdatedAt?: number;
  /** True while the patient page is pushing location updates. */
  liveSharing?: boolean;
};

/* ---------- Community help task types ---------- */

export const HELP_STATUSES = ['Open', 'Accepted', 'In Progress', 'Completed'] as const;
export type HelpTaskStatus = (typeof HELP_STATUSES)[number];

export type HelpTaskCategory =
  | 'Patient transport'
  | 'Medical supply delivery'
  | 'Groceries & errands'
  | 'Companion & escort';

export type HelpTask = {
  id: string;
  title: string;
  category: HelpTaskCategory;
  details: string;
  area: string;
  distanceKm: number;
  postedBy: string;
  timeframe: string;
  status: HelpTaskStatus;
  acceptedBy?: string;
  /** Optional Google Maps coordinates captured in the post form. */
  lat?: number;
  lng?: number;
};

/* ---------- Storage keys & event bus ---------- */

const BLOOD_KEY = 'careconnect-blood-requests';
const HELP_KEY = 'careconnect-help-tasks';
const LEGACY_SEED_KEY = 'careconnect-assistance-seeded-v1';
const SEED_ID_PREFIX = 'seed-';
const CHANGE_EVENT = 'careconnect:assistance-changed';

const H = 60 * 60 * 1000;
const M = 60 * 1000;

function emit() {
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function subscribeAssistance(cb: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(CHANGE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

/* ---------- Low-level helpers ---------- */

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Quota/security errors — demo continues in memory only.
  }
}

/**
 * One-time cleanup for browsers that already cached the old dummy seed data:
 * strip every entry whose id starts with "seed-" and drop the legacy seed flag.
 * User-created entries (crypto.randomUUID ids) are preserved untouched.
 */
function stripLegacySeeds<T extends { id: string }>(key: string): T[] {
  const items = readJSON<T[]>(key, []);
  const cleaned = items.filter((i) => !String(i.id).startsWith(SEED_ID_PREFIX));
  if (cleaned.length !== items.length) writeJSON(key, cleaned);
  try {
    localStorage.removeItem(LEGACY_SEED_KEY);
  } catch {
    // ignore
  }
  return cleaned;
}

export function getBloodRequests(): BloodRequest[] {
  return stripLegacySeeds<BloodRequest>(BLOOD_KEY);
}

export function getHelpTasks(): HelpTask[] {
  return stripLegacySeeds<HelpTask>(HELP_KEY);
}

/* ---------- Mutations (each notifies subscribers) ---------- */

export function addBloodRequest(input: {
  bloodGroup: string;
  units: number;
  hospital: string;
  /** Hospital name; falls back to the hospital string when omitted. */
  hospitalName?: string;
  urgency: BloodUrgency;
  message: string;
  ambulanceRequest?: boolean;
  lat?: number;
  lng?: number;
}): BloodRequest {
  const hospitalName = (input.hospitalName ?? input.hospital).trim();
  const request: BloodRequest = {
    id: crypto.randomUUID(),
    patientName: 'You (Alex Morgan)',
    mine: true,
    bloodGroup: input.bloodGroup,
    units: Math.min(10, Math.max(1, Math.round(input.units) || 1)),
    hospital: input.hospital.trim(),
    hospitalName,
    ambulanceRequest: Boolean(input.ambulanceRequest),
    distanceKm: Math.round((0.6 + Math.random() * 2.2) * 10) / 10,
    urgency: input.urgency,
    message: input.message.trim(),
    status: 'Submitted',
    createdAt: Date.now(),
    ...(typeof input.lat === 'number' && typeof input.lng === 'number'
      ? { lat: input.lat, lng: input.lng }
      : {}),
  };
  writeJSON(BLOOD_KEY, [request, ...getBloodRequests()]);
  emit();
  return request;
}

export function nextBloodStage(status: BloodStage): BloodStage | null {
  const i = BLOOD_STAGES.indexOf(status);
  return i >= 0 && i < BLOOD_STAGES.length - 1 ? BLOOD_STAGES[i + 1] : null;
}

/** Advance a blood request one stage along the stepper. */
export function advanceBloodRequest(id: string): BloodStage | null {
  let advanced: BloodStage | null = null;
  const next = getBloodRequests().map((r) => {
    if (r.id !== id) return r;
    const target = nextBloodStage(r.status);
    if (!target) return r;
    advanced = target;
    return { ...r, status: target };
  });
  if (advanced) {
    writeJSON(BLOOD_KEY, next);
    emit();
  }
  return advanced;
}

/* ---------- Emergency transport: ambulance acceptance & live location ---------- */

/** Volunteer with an ambulance accepts the patient's transport request. */
export function acceptAmbulanceRequest(id: string, volunteerName: string): boolean {
  let accepted = false;
  const next = getBloodRequests().map((r) => {
    if (r.id !== id || !r.ambulanceRequest || r.acceptedBy) return r;
    accepted = true;
    return { ...r, acceptedBy: volunteerName, acceptedAt: Date.now() };
  });
  if (accepted) {
    writeJSON(BLOOD_KEY, next);
    emit();
  }
  return accepted;
}

/** Patient starts/stops pushing live location; also seeds the first reading. */
export function setLiveSharing(
  id: string,
  sharing: boolean,
  coords?: { lat: number; lng: number },
): void {
  const next = getBloodRequests().map((r) => {
    if (r.id !== id) return r;
    return {
      ...r,
      liveSharing: sharing,
      ...(coords ? { liveLat: coords.lat, liveLng: coords.lng, liveUpdatedAt: Date.now() } : {}),
    };
  });
  writeJSON(BLOOD_KEY, next);
  emit();
}

/** Push a fresh live-location reading for a request. */
export function updateLiveLocation(id: string, lat: number, lng: number): void {
  const next = getBloodRequests().map((r) =>
    r.id === id ? { ...r, liveLat: lat, liveLng: lng, liveUpdatedAt: Date.now(), liveSharing: true } : r,
  );
  writeJSON(BLOOD_KEY, next);
  emit();
}

/** Post a new (non-medical) task on the Community Help Board via the UI. */
export function addHelpTask(input: {
  title: string;
  category: HelpTaskCategory;
  details: string;
  area: string;
  distanceKm: number;
  timeframe: string;
  lat?: number;
  lng?: number;
}): HelpTask {
  const task: HelpTask = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    category: input.category,
    details: input.details.trim(),
    area: input.area.trim(),
    distanceKm: Math.max(0, Math.round((input.distanceKm || 0) * 10) / 10),
    postedBy: 'You',
    timeframe: input.timeframe.trim(),
    status: 'Open',
    ...(typeof input.lat === 'number' && typeof input.lng === 'number'
      ? { lat: input.lat, lng: input.lng }
      : {}),
  };
  writeJSON(HELP_KEY, [task, ...getHelpTasks()]);
  emit();
  return task;
}

/** Open → Accepted (a volunteer takes the task). */
export function acceptHelpTask(id: string) {
  const next = getHelpTasks().map((t) =>
    t.id === id && t.status === 'Open' ? { ...t, status: 'Accepted' as HelpTaskStatus, acceptedBy: 'You' } : t
  );
  writeJSON(HELP_KEY, next);
  emit();
}

/** Accepted → In Progress → Completed. */
export function advanceHelpTask(id: string) {
  const order: HelpTaskStatus[] = ['Open', 'Accepted', 'In Progress', 'Completed'];
  const next = getHelpTasks().map((t) => {
    if (t.id !== id) return t;
    const i = order.indexOf(t.status);
    const target = order[Math.min(order.length - 1, i + 1)];
    return { ...t, status: target, acceptedBy: target === 'Open' ? undefined : (t.acceptedBy ?? 'You') };
  });
  writeJSON(HELP_KEY, next);
  emit();
}

/** Move one step back (Completed → In Progress → Accepted → Open). */
export function revertHelpTask(id: string) {
  const order: HelpTaskStatus[] = ['Open', 'Accepted', 'In Progress', 'Completed'];
  const next = getHelpTasks().map((t) => {
    if (t.id !== id) return t;
    const i = order.indexOf(t.status);
    const target = order[Math.max(0, i - 1)];
    return { ...t, status: target, acceptedBy: target === 'Open' ? undefined : t.acceptedBy };
  });
  writeJSON(HELP_KEY, next);
  emit();
}

/** Remove a single blood / transport request. */
export function removeBloodRequest(id: string): void {
  writeJSON(BLOOD_KEY, getBloodRequests().filter((r) => r.id !== id));
  emit();
}

/** Remove every finished (Delivered / Fulfilled) request. Returns how many were removed. */
export function clearCompletedBloodRequests(): number {
  const all = getBloodRequests();
  const remaining = all.filter((r) => r.status !== 'Delivered / Fulfilled');
  if (remaining.length !== all.length) {
    writeJSON(BLOOD_KEY, remaining);
    emit();
  }
  return all.length - remaining.length;
}

/** Remove a single help-board task. */
export function removeHelpTask(id: string): void {
  writeJSON(HELP_KEY, getHelpTasks().filter((t) => t.id !== id));
  emit();
}

/** Remove every completed help-board task. Returns how many were removed. */
export function clearCompletedHelpTasks(): number {
  const all = getHelpTasks();
  const remaining = all.filter((t) => t.status !== 'Completed');
  if (remaining.length !== all.length) {
    writeJSON(HELP_KEY, remaining);
    emit();
  }
  return all.length - remaining.length;
}

/** Remove EVERYTHING in this browser (blood requests + help tasks). */
export function clearAllData() {
  try {
    localStorage.removeItem(BLOOD_KEY);
    localStorage.removeItem(HELP_KEY);
    localStorage.removeItem(LEGACY_SEED_KEY);
  } catch {
    // ignore
  }
  emit();
}

/* ---------- Shared hook (same-tab + cross-tab sync) ---------- */

export type AssistanceSnapshot = { blood: BloodRequest[]; help: HelpTask[] };

const readSnapshot = (): AssistanceSnapshot => ({
  blood: getBloodRequests(),
  help: getHelpTasks(),
});

export function useAssistance(): AssistanceSnapshot {
  const [snapshot, setSnapshot] = useState<AssistanceSnapshot>(readSnapshot);
  useEffect(() => subscribeAssistance(() => setSnapshot(readSnapshot())), []);
  return snapshot;
}

/* ---------- Google Maps (keyless) helpers ---------- */

const toCoords = (lat?: number, lng?: number): string | null =>
  typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
    ? `${lat.toFixed(6)},${lng.toFixed(6)}`
    : null;

/** Keyless Google Maps iframe embed (works without an API key). */
export function mapsEmbedSrc(input: { lat?: number; lng?: number; query?: string }): string {
  const coords = toCoords(input.lat, input.lng);
  const q = coords ?? encodeURIComponent((input.query ?? '').trim());
  return `https://maps.google.com/maps?q=${q}&z=15&output=embed`;
}

/** Open the location in Google Maps (new tab). */
export function mapsOpenUrl(input: { lat?: number; lng?: number; query?: string }): string {
  const coords = toCoords(input.lat, input.lng);
  const query = coords ?? (input.query ?? '').trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** Turn-by-turn directions to the patient in Google Maps (volunteer side). */
export function mapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/* ---------- Volunteer roster (Wakanda command metrics) ---------- */

export type VolunteerProfile = {
  id: string;
  name: string;
  role: string;
  area: string;
  isAvailable: boolean;
  /** Volunteer has an ambulance and can transport patients to hospital. */
  hasAmbulance?: boolean;
  /** Ambulance / vehicle registration shown to the patient. */
  vehicle?: string;
};

/** Signed-in volunteer for this browser session (the "you" on the volunteer side). */
export const CURRENT_VOLUNTEER_ID = 'vol-05';

/** Registered peer donors / community volunteers ready for dispatch (demo roster). */
export const VOLUNTEER_ROSTER: VolunteerProfile[] = [
  { id: 'vol-01', name: 'Rahul Verma', role: 'Peer donor · O+', area: 'Koregaon Park', isAvailable: true, hasAmbulance: false },
  { id: 'vol-02', name: 'Sneha Kulkarni', role: 'Peer donor · B+', area: 'Baner', isAvailable: true, hasAmbulance: false },
  { id: 'vol-03', name: 'Amit Joshi', role: 'Community volunteer', area: 'Aundh', isAvailable: true, hasAmbulance: true, vehicle: 'MH-12-AB-4821' },
  { id: 'vol-04', name: 'Priya Nair', role: 'Peer donor · A+', area: 'Shivajinagar', isAvailable: false, hasAmbulance: false },
  { id: 'vol-05', name: 'Kiran Patil', role: 'Community volunteer', area: 'Wakad', isAvailable: true, hasAmbulance: true, vehicle: 'MH-14-CQ-7730' },
  { id: 'vol-06', name: 'Meera Iyer', role: 'Peer donor · AB+', area: 'Kothrud', isAvailable: true, hasAmbulance: false },
];

/** The volunteer browsing this screen — has an ambulance in the demo. */
export const CURRENT_VOLUNTEER =
  VOLUNTEER_ROSTER.find((v) => v.id === CURRENT_VOLUNTEER_ID) ?? VOLUNTEER_ROSTER[0];

export function getAvailableVolunteerCount(): number {
  return VOLUNTEER_ROSTER.filter((volunteer) => volunteer.isAvailable).length;
}

/* ---------- Display helpers ---------- */

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < M) return 'just now';
  if (diff < H) return `${Math.floor(diff / M)} min ago`;
  if (diff < 24 * H) return `${Math.floor(diff / H)} hr ago`;
  return `${Math.floor(diff / (24 * H))} d ago`;
}

export const BLOOD_GROUPS = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'] as const;
