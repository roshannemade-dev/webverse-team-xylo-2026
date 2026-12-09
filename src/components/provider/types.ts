// ─────────────────────────────────────────────────────────────────────────────
// CareConnect — Provider Assistance Types & Stages
// ─────────────────────────────────────────────────────────────────────────────
// Mirrors the shared-stage approach used by the team's blood module:
// Patient and Provider always see the same request stage.
// ─────────────────────────────────────────────────────────────────────────────

import { Activity, Pill, Truck, type LucideIcon } from 'lucide-react';
import type { RequestItem } from '../../types/careconnect';

export const PROVIDER_STAGES = [
  'Submitted',
  'In Review',
  'In Progress',
  'Completed',
] as const;

export type ProviderStage = (typeof PROVIDER_STAGES)[number];

export type ProviderRequest = RequestItem;


export type DoctorOption = {
  name: string;
  specialty: string;
};

export type ProviderSubmission = {
  type: string;
  details: string;
  location: string;
  message: string;
  lat?: number;
  lng?: number;
};

export const PROVIDER_REQUEST_TYPES = [
  'Prescription medicine pickup',
  'Emergency transport',
  'Health emergency',
] as const;

export const PROVIDER_SLUGS: Record<string, string> = {
  'Prescription medicine pickup': 'medicine-pickup',
  'Emergency transport': 'emergency-transport',
  'Health emergency': 'health-emergency',
};

export const PROVIDER_TYPES_BY_SLUG: Record<string, string> =
  Object.fromEntries(
    Object.entries(PROVIDER_SLUGS).map(([type, slug]) => [slug, type]),
  );

export function normalizeProviderStatus(status: string): ProviderStage {
  if (status === 'New') return 'Submitted';
  if (status === 'In progress') return 'In Progress';
  if (PROVIDER_STAGES.includes(status as ProviderStage)) {
    return status as ProviderStage;
  }
  return 'Submitted';
}

export function nextProviderStage(
  status: string,
): ProviderStage | null {
  const current = normalizeProviderStatus(status);
  const index = PROVIDER_STAGES.indexOf(current);
  return index >= 0 && index < PROVIDER_STAGES.length - 1
    ? PROVIDER_STAGES[index + 1]
    : null;
}

export function providerAction(status: string): {
  label: string;
  next: ProviderStage;
} | null {
  const next = nextProviderStage(status);
  if (!next) return null;
  if (next === 'In Review') return { label: 'Start review', next };
  if (next === 'In Progress') return { label: 'Start work', next };
  return { label: 'Mark completed', next };
}

export function providerTypeMeta(type: string): {
  Icon: LucideIcon;
  className: string;
} {
  if (type === 'Prescription medicine pickup') {
    return { Icon: Pill, className: 'supply' };
  }
  if (type === 'Emergency transport') {
    return { Icon: Truck, className: 'transport' };
  }
  return { Icon: Activity, className: 'emergency' };
}

export function isProviderRequestType(type: string): boolean {
  return (PROVIDER_REQUEST_TYPES as readonly string[]).includes(type);
}
