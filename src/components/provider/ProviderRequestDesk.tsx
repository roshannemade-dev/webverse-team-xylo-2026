import { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  Clock3,
  ExternalLink,
  HeartPulse,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { formatWhen, type RequestItem } from '../../types/careconnect';
import { replaceRequests, useCareConnectState } from '../../state/careconnectStore';
import { mapsDirectionsUrl } from '../assistance/store';
import ProviderStatusStepper from './ProviderStatusStepper';
import {
  PROVIDER_STAGES,
  isProviderRequestType,
  normalizeProviderStatus,
  providerAction,
  providerTypeMeta,
  type ProviderStage,
} from './types';
import '../assistance/assistance.css';
import './provider-requests.css';

const FILTERS: Array<'All' | ProviderStage> = ['All', ...PROVIDER_STAGES];

/**
 * Provider assistance request desk. It shares the same careconnect-requests
 * store as the Patient and appointment workspaces, so status updates are
 * immediately visible on both sides.
 */
export default function ProviderRequestDesk({
  onNotify,
}: {
  onNotify?: (message: string) => void;
}) {
  const { requests } = useCareConnectState();
  const [statusFilter, setStatusFilter] = useState<'All' | ProviderStage>('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const inbox = useMemo(
    () =>
      requests.filter(
        (request) =>
          request.destination === 'Provider' &&
          isProviderRequestType(request.type),
      ),
    [requests],
  );

  const staged = useMemo(
    () =>
      inbox.map((request) => ({
        ...request,
        stage: normalizeProviderStatus(request.status),
      })),
    [inbox],
  );

  const shown = useMemo(
    () =>
      [...staged]
        .filter(
          (request) =>
            statusFilter === 'All' || request.stage === statusFilter,
        )
        .filter(
          (request) => typeFilter === 'All' || request.type === typeFilter,
        )
        .sort((a, b) => {
          const done =
            Number(a.stage === 'Completed') - Number(b.stage === 'Completed');
          if (done !== 0) return done;
          return (
            (Date.parse(b.createdAt || '') || 0) -
            (Date.parse(a.createdAt || '') || 0)
          );
        }),
    [staged, statusFilter, typeFilter],
  );

  const activeCount = staged.filter(
    (request) => request.stage !== 'Completed',
  ).length;
  const reviewCount = staged.filter(
    (request) =>
      request.stage === 'In Review' || request.stage === 'In Progress',
  ).length;
  const completedCount = staged.filter(
    (request) => request.stage === 'Completed',
  ).length;
  const countFor = (filter: 'All' | ProviderStage) =>
    filter === 'All'
      ? staged.length
      : staged.filter((request) => request.stage === filter).length;

  const advance = (request: RequestItem) => {
    const action = providerAction(request.status);
    if (!action) return;
    replaceRequests(
      requests.map((item) =>
        item.id === request.id
          ? {
              ...item,
              status: action.next,
              updatedAt: new Date().toISOString(),
              handledAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    onNotify?.(`${request.type} moved to ${action.next}.`);
  };

  return (
    <div className="provider-request-desk-wrap" id="provider-assistance">
      <div className="section-heading">
        <div>
          <div className="section-kicker">PROVIDER ASSISTANCE</div>
          <h2>Patient assistance requests</h2>
          <p>
            Medicine pickup, emergency transport, and health emergency requests
            arrive here. Blood requests stay with Volunteers.
          </p>
        </div>
      </div>

      <div className="stat-grid">
        <div>
          <span className="stat-icon mint">
            <Activity size={20} />
          </span>
          <div>
            <small>ACTIVE REQUESTS</small>
            <b>{activeCount}</b>
            <p>Awaiting provider action</p>
          </div>
        </div>
        <div>
          <span className="stat-icon peach">
            <Clock3 size={20} />
          </span>
          <div>
            <small>IN REVIEW / PROGRESS</small>
            <b>{reviewCount}</b>
            <p>Currently being handled</p>
          </div>
        </div>
        <div>
          <span className="stat-icon lavender">
            <Check size={20} />
          </span>
          <div>
            <small>COMPLETED</small>
            <b>{completedCount}</b>
            <p>Requests completed end-to-end</p>
          </div>
        </div>
      </div>

      <div className="workspace-layout">
        <section
          className="workspace-panel"
          id="inbox"
          aria-label="Provider assistance request desk"
        >
          <div className="panel-heading">
            <div>
              <div className="section-kicker">PATIENT CARE</div>
              <h2>Patient request desk</h2>
              <p>
                Only Provider-routed assistance requests are shown here.
              </p>
            </div>
            <span className="count-badge">{inbox.length} total</span>
          </div>

          <div className="cc-feed-filters" role="group" aria-label="Filter requests">
            <span className="cc-filter">
              <Activity size={14} aria-hidden="true" />
              <select
                aria-label="Filter by request type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
              >
                <option value="All">All request types</option>
                <option>Prescription medicine pickup</option>
                <option>Emergency transport</option>
                <option>Health emergency</option>
              </select>
            </span>
          </div>

          <div
            className="cc-chip-row"
            role="tablist"
            aria-label="Filter requests by status"
          >
            {FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={statusFilter === filter}
                className={`cc-chip${statusFilter === filter ? ' active' : ''}`}
                onClick={() => setStatusFilter(filter)}
              >
                {filter} <b>{countFor(filter)}</b>
              </button>
            ))}
          </div>

          <div className="cc-feed-meta">
            <span aria-live="polite">
              Showing {shown.length} request{shown.length === 1 ? '' : 's'}
            </span>
            <span>Newest first · shared patient status</span>
          </div>

          {shown.length === 0 ? (
            <div className="workspace-empty">
              <span>
                <Activity size={25} />
              </span>
              <b>
                {inbox.length === 0
                  ? 'No patient requests yet'
                  : 'No requests match these filters'}
              </b>
              <p>
                {inbox.length === 0
                  ? 'Switch to the Patient view and submit a medicine, transport, or emergency request to see it here.'
                  : 'Try another status or request type filter.'}
              </p>
            </div>
          ) : (
            <div className="cc-feed-list">
              {shown.map((request) => {
                const meta = providerTypeMeta(request.type);
                const Icon = meta.Icon;
                const action = providerAction(request.status);
                const urgent = request.type === 'Health emergency';
                return (
                  <article
                    key={request.id}
                    className={`cc-feed-card${urgent ? ' critical' : ''}`}
                    aria-label={`${request.type} by ${request.patientName || 'Alex Morgan'}, status ${request.stage}`}
                  >
                    <div className="cc-feed-top">
                      <span className={`cc-task-icon ${meta.className}`}>
                        <Icon size={20} />
                      </span>
                      <div className="cc-feed-id">
                        <b>
                          {request.patientName || 'Alex Morgan'}
                          <span
                            className={`cp-request-type-badge ${
                              urgent
                                ? 'emergency'
                                : request.type === 'Emergency transport'
                                  ? 'transport'
                                  : ''
                            }`}
                          >
                            {request.type}
                          </span>
                        </b>
                        <small>
                          <span>
                            <MapPin size={11} aria-hidden="true" />
                            {request.location}
                          </span>
                          <span>
                            <Clock3 size={11} aria-hidden="true" />
                            {request.createdAt
                              ? formatWhen(request.createdAt)
                              : 'Saved in this browser'}
                          </span>
                          {typeof request.lat === 'number' &&
                            typeof request.lng === 'number' && (
                              <a
                                className="cc-map-inline"
                                href={mapsDirectionsUrl(
                                  request.lat,
                                  request.lng,
                                )}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ExternalLink size={10} aria-hidden="true" />
                                Directions
                              </a>
                            )}
                        </small>
                      </div>
                      <span
                        className={`cc-stage-pill${
                          request.stage === 'Completed' ? ' final' : ''
                        }`}
                      >
                        {request.stage}
                      </span>
                    </div>

                    <p className="cc-feed-msg">{request.details}</p>
                    {request.message && (
                      <p className="cc-feed-msg">
                        <MessageCircle
                          size={11}
                          aria-hidden="true"
                          style={{ verticalAlign: '-1px', marginRight: 5 }}
                        />
                        “{request.message}”
                      </p>
                    )}

                    <div className="cc-req-status-line">
                      <small>4-stage progress</small>
                    </div>
                    <ProviderStatusStepper status={request.status} compact />

                    <div className="cc-feed-foot">
                      <small className="cc-stage-note">
                        {request.stage === 'Submitted' &&
                          '① Awaiting provider review.'}
                        {request.stage === 'In Review' &&
                          '② Under review — start work when ready.'}
                        {request.stage === 'In Progress' &&
                          '③ Being handled — mark completed when done.'}
                        {request.stage === 'Completed' &&
                          '✓ Completed — the patient can see the final status.'}
                      </small>
                      {action ? (
                        <button
                          type="button"
                          className={`cc-fulfill ${
                            action.next === 'In Progress'
                              ? 'approve'
                              : action.next === 'Completed'
                                ? 'deliver'
                                : ''
                          }`}
                          onClick={() => advance(request)}
                        >
                          {action.next === 'Completed' ? (
                            <Check size={15} aria-hidden="true" />
                          ) : (
                            <ArrowRight size={15} aria-hidden="true" />
                          )}
                          {action.label}
                        </button>
                      ) : (
                        <button type="button" className="cc-fulfill" disabled>
                          <Check size={15} aria-hidden="true" /> Completed —
                          thank you
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <aside className="workspace-aside">
          <div className="side-card guidance">
            <span className="side-icon">
              <HeartPulse size={18} aria-hidden="true" />
            </span>
            <h3>How requests are handled</h3>
            <ol className="cc-howto">
              <li>
                <b>Submitted</b> — patient sends a request; it appears here.
              </li>
              <li>
                <b>In Review</b> — you start reviewing the details.
              </li>
              <li>
                <b>In Progress</b> — you are actively handling the request.
              </li>
              <li>
                <b>Completed</b> — the patient sees the final status.
              </li>
            </ol>
            <div className="guidance-note">
              Status changes update the patient’s tracker in this browser.
            </div>
          </div>

          <div className="side-card guidance">
            <span className="side-icon">
              <ShieldCheck size={18} aria-hidden="true" />
            </span>
            <h3>Good to know</h3>
            <p>
              Blood requests route <b>only</b> to volunteers. Medicine,
              transport and health emergencies are handled here.
            </p>
            <div className="guidance-note">
              For urgent situations, call your local emergency number.
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
