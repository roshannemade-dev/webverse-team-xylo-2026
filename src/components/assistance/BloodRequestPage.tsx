import { useEffect } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Droplets,
  PackageCheck,
  Users,
} from 'lucide-react';
import BloodRequestForm from './BloodRequestForm';
import { BLOOD_STAGES } from './store';
import './assistance.css';

const STAGE_DETAILS = [
  { title: BLOOD_STAGES[0], Icon: Droplets, text: 'You submit the request — it is logged instantly and routed to the volunteer Peer Donor Feed.' },
  { title: BLOOD_STAGES[1], Icon: Users, text: 'A community donor sees your group and taps Fulfill / Donate Blood — a match is recorded.' },
  { title: BLOOD_STAGES[2], Icon: BadgeCheck, text: 'The donation is verified and approved at the hospital or blood bank.' },
  { title: BLOOD_STAGES[3], Icon: PackageCheck, text: 'Units are handed over — your stepper closes as Delivered / Fulfilled.' },
];

/**
 * BloodRequestPage — the dedicated page for emergency blood donation requests.
 * Routed at #/blood. Everything blood lives here: the urgent request form,
 * the patient's live request list with the 4-stage stepper, and the process
 * explainer. Core dashboard UI is unchanged.
 */
export default function BloodRequestPage({
  onBack,
}: {
  onBack: () => void;
}) {
  useEffect(() => {
    const previous = document.title;
    document.title = 'CareConnect — Emergency Blood Requests';
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="cc-page">
      {/* ---------- Page hero ---------- */}
      <div className="cc-page-hero">
        <div className="cc-page-copy">
          <button type="button" className="cc-page-back" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to CareConnect
          </button>
          <span className="cc-page-kicker"><Droplets size={13} aria-hidden="true" /> EMERGENCY BLOOD REQUESTS</span>
          <h1>Request blood,<br /><em>right now.</em></h1>
          <p>
            This page is only for emergency blood donation requests — nothing else.
            Log a request in under a minute and follow it from Submitted to
            Delivered / Fulfilled while peer donors respond nearby.
          </p>
        </div>
        <div className="cc-page-art" aria-hidden="true">
          <Droplets size={148} strokeWidth={0.85} />
        </div>
      </div>

      {/* ---------- The form + my requests (live 4-stage stepper) ---------- */}
      <div id="blood-request-form" className="cc-page-anchor">
        <BloodRequestForm />
      </div>

      {/* ---------- How the 4 stages work ---------- */}
      <div className="cc-page-how" aria-label="How the four request stages work">
        <div className="cc-how-head">
          <div className="cc-card-kicker teal">HOW IT WORKS</div>
          <h2>From request to fulfilled, in 4 stages</h2>
          <p>Every blood request on CareConnect moves through the same shared stepper — the patient and the volunteer always see the same stage.</p>
        </div>
        <ol className="cc-page-stages">
          {STAGE_DETAILS.map(({ title, Icon, text }, i) => (
            <li key={title} className="cc-stage-card">
              <span className="cc-stage-num">{i + 1}</span>
              <span className="cc-stage-icon"><Icon size={20} aria-hidden="true" /></span>
              <b>{title}</b>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
