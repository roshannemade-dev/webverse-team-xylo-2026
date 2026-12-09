import { useEffect } from 'react';
import {
  Activity,
  ArrowLeft,
  BadgeCheck,
  Clock3,
  HeartPulse,
  ShieldCheck,
} from 'lucide-react';
import ProviderRequestForm from './ProviderRequestForm';
import {
  PROVIDER_STAGES,
  providerTypeMeta,
  type DoctorOption,
  type ProviderRequest,
  type ProviderSubmission,
} from './types';
import '../assistance/assistance.css';
import './provider-requests.css';

const STAGE_DETAILS = [
  {
    title: PROVIDER_STAGES[0],
    Icon: ShieldCheck,
    text: 'You submit the request — it is logged and routed to the Provider request desk.',
  },
  {
    title: PROVIDER_STAGES[1],
    Icon: Clock3,
    text: 'A provider starts reviewing the details and confirms the next action.',
  },
  {
    title: PROVIDER_STAGES[2],
    Icon: Activity,
    text: 'The provider is working on your request and updates the shared status.',
  },
  {
    title: PROVIDER_STAGES[3],
    Icon: BadgeCheck,
    text: 'The request is complete — the tracker closes for both sides.',
  },
];

/**
 * Dedicated Provider assistance page using the same cc-page design language
 * as the team's emergency blood page.
 */
export default function ProviderRequestPage({
  requestType,
  requests,
  doctors,
  onBack,
  onSubmit,
}: {
  requestType: string;
  requests: ProviderRequest[];
  doctors: DoctorOption[];
  onBack: () => void;
  onSubmit: (submission: ProviderSubmission) => void;
}) {
  const meta = providerTypeMeta(requestType);
  const Icon = meta.Icon;

  useEffect(() => {
    const previous = document.title;
    document.title = `CareConnect — ${requestType}`;
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, [requestType]);

  return (
    <div className="cc-page">
      <div className="cc-page-hero provider">
        <div className="cc-page-copy">
          <button type="button" className="cc-page-back" onClick={onBack}>
            <ArrowLeft size={15} aria-hidden="true" /> Back to CareConnect
          </button>
          <span className="cc-page-kicker">
            <Icon size={13} aria-hidden="true" /> PROVIDER ASSISTANCE
          </span>
          <h1>
            Request support,<br />
            <em>right when you need it.</em>
          </h1>
          <p>
            Medicine pickup, emergency transport, and health emergency requests
            are handled here. Submit the form and follow the same four stages
            the Provider sees on their request desk.
          </p>
        </div>
        <div className="cc-page-art" aria-hidden="true">
          <HeartPulse size={148} strokeWidth={0.85} />
        </div>
      </div>

      <div id="provider-request-form" className="cc-page-anchor">
        <ProviderRequestForm
          requestType={requestType}
          requests={requests}
          doctors={doctors}
          onSubmit={onSubmit}
        />
      </div>

      <div className="cc-page-how" aria-label="How provider request stages work">
        <div className="cc-how-head">
          <div className="cc-card-kicker teal">HOW IT WORKS</div>
          <h2>From request to completed, in 4 stages</h2>
          <p>
            Every provider request moves through the same shared stepper — the
            Patient and Provider always see the same stage.
          </p>
        </div>
        <ol className="cc-page-stages">
          {STAGE_DETAILS.map(({ title, Icon: StageIcon, text }, index) => (
            <li key={title} className="cc-stage-card provider">
              <span className="cc-stage-num">{index + 1}</span>
              <span className="cc-stage-icon">
                <StageIcon size={20} aria-hidden="true" />
              </span>
              <b>{title}</b>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
