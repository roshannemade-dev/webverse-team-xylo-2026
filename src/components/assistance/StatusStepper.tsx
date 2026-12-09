import { Check } from 'lucide-react';
import { BLOOD_STAGES, type BloodStage } from './store';
import './assistance.css';

/**
 * Shared 4-stage visual stepper for emergency blood requests:
 * Submitted ➔ Matched ➔ Approved ➔ Delivered / Fulfilled.
 * When the request reaches the final stage every step renders as done.
 */
export default function StatusStepper({
  status,
  compact = false,
}: {
  status: BloodStage;
  compact?: boolean;
}) {
  const current = Math.max(0, BLOOD_STAGES.indexOf(status));
  const isFinal = current === BLOOD_STAGES.length - 1;

  return (
    <ol
      className={`cc-stepper${compact ? ' compact' : ''}`}
      aria-label={`Request progress: ${status}. Stage ${current + 1} of ${BLOOD_STAGES.length}.`}
    >
      {BLOOD_STAGES.map((stage, index) => {
        const state = index < current || isFinal ? 'done' : index === current ? 'current' : 'todo';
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
