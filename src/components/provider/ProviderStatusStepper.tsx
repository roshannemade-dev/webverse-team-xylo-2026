import { Check } from 'lucide-react';
import {
  PROVIDER_STAGES,
  normalizeProviderStatus,
} from './types';
import '../assistance/assistance.css';

/**
 * Shared Provider 4-stage visual stepper:
 * Submitted ➔ In Review ➔ In Progress ➔ Completed.
 * Uses the same cc-stepper styling as the blood module so the Patient and
 * Provider views show one consistent status language.
 */
export default function ProviderStatusStepper({
  status,
  compact = false,
}: {
  status: string;
  compact?: boolean;
}) {
  const current = PROVIDER_STAGES.indexOf(normalizeProviderStatus(status));
  const isFinal = current === PROVIDER_STAGES.length - 1;

  return (
    <ol
      className={`cc-stepper${compact ? ' compact' : ''}`}
      aria-label={`Request progress: ${normalizeProviderStatus(status)}. Stage ${current + 1} of ${PROVIDER_STAGES.length}.`}
    >
      {PROVIDER_STAGES.map((stage, index) => {
        const state =
          index < current || isFinal
            ? 'done'
            : index === current
              ? 'current'
              : 'todo';
        return (
          <li
            key={stage}
            className={`cc-step ${state}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="cc-dot" aria-hidden="true">
              {state === 'done' ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span className="cc-label">{stage}</span>
          </li>
        );
      })}
    </ol>
  );
}
