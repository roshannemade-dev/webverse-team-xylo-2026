import { useMemo } from 'react';
import { BadgeCheck, Check, Clock3, MapPin, PackageCheck, Pill, Truck } from 'lucide-react';
import {
  isVolunteerSupplyRequest,
  statusLabel,
  statusTone,
  type RequestItem,
} from '../../types/careconnect';
import { replaceRequests, useCareConnectState } from '../../state/careconnectStore';
import './volunteer-tasks.css';

/** The volunteer pipeline for supply tasks (medicine pickup). */
const SUPPLY_STAGES = ['Submitted', 'Accepted', 'Collected', 'Completed'] as const;

export const normalizeSupplyStage = (status?: string): (typeof SUPPLY_STAGES)[number] => {
  // Read the raw status — statusLabel() maps "Accepted" onto "In progress".
  const value = (status ?? '').trim().toLowerCase();
  if (value === 'completed' || value === 'delivered') return 'Completed';
  if (value === 'in progress' || value === 'collected') return 'Collected';
  if (value === 'accepted' || value === 'in review' || value === 'approved') return 'Accepted';
  return 'Submitted';
};

const canAdvance = (status?: string) => normalizeSupplyStage(status) !== 'Completed';

type VolunteerTasksProps = {
  onNotify?: (message: string) => void;
};

/**
 * Volunteer supply tasks — medicine pickup requests raised by patients.
 * These were previously routed to the Provider desk; they now live here.
 */
export default function VolunteerTasks({ onNotify }: VolunteerTasksProps) {
  const { requests } = useCareConnectState();

  const tasks = useMemo(
    () =>
      requests
        .filter((request) => isVolunteerSupplyRequest(request))
        .sort(
          (a, b) =>
            (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0),
        ),
    [requests],
  );

  const active = tasks.filter((t) => normalizeSupplyStage(t.status) !== 'Completed').length;
  const done = tasks.length - active;

  const advance = (task: RequestItem) => {
    const stage = normalizeSupplyStage(task.status);
    const next =
      stage === 'Submitted' ? 'Accepted' : stage === 'Accepted' ? 'In progress' : 'Completed';
    replaceRequests(
      requests.map((item) => (item.id === task.id ? { ...item, status: next } : item)),
    );
    onNotify?.(
      next === 'Completed'
        ? 'Medicine pickup completed — the patient has been notified.'
        : `Medicine pickup updated to ${next}.`,
    );
  };

  return (
    <section className="workspace-panel" id="supply-tasks" aria-label="Volunteer medicine tasks">
      <div className="panel-heading">
        <div>
          <div className="section-kicker">COMMUNITY SUPPORT</div>
          <h2>Medicine pickup tasks</h2>
          <p>
            Prescription pickups requested by patients. Collect the medicine and update the status
            as you go.
          </p>
        </div>
        <span className="count-badge">
          {active} active · {done} done
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="workspace-empty">
          <span>
            <Pill size={25} />
          </span>
          <b>No medicine pickup requests</b>
          <p>
            When a patient requests a prescription pickup from the patient dashboard, it appears
            here instantly for volunteers to handle.
          </p>
        </div>
      ) : (
        <div className="cc-feed-list">
          {tasks.map((task) => {
            const stage = normalizeSupplyStage(task.status);
            const finished = stage === 'Completed';
            return (
              <article
                key={task.id}
                className={`cc-feed-card${finished ? ' is-done' : ''}`}
                aria-label={`Medicine pickup for ${task.patientName}, status ${stage}`}
              >
                <div className="cc-feed-top">
                  <span className="cc-supply-dot">
                    <Pill size={16} aria-hidden="true" />
                  </span>
                  <div className="cc-feed-id">
                    <b>
                      {task.patientName}
                      {task.destination === 'Provider' && (
                        <span className="cc-mine-tag">Sent to Provider (legacy)</span>
                      )}
                    </b>
                    <small>
                      <span>
                        <MapPin size={11} aria-hidden="true" />
                        {task.location || 'Location not given'}
                      </span>
                      <span>
                        <Clock3 size={11} aria-hidden="true" />
                        {task.createdAt ? new Date(task.createdAt).toLocaleDateString() : 'Just now'}
                      </span>
                    </small>
                  </div>
                  <span className={`status-pill ${statusTone(task.status)}`}>{stage}</span>
                </div>

                {task.details && <p className="cc-feed-msg">{task.details}</p>}
                {task.message && <p className="cc-feed-msg">“{task.message}”</p>}

                <div className="cc-req-status-line">
                  <span className="cc-stage-pill">{task.type}</span>
                  {task.priority && <span className="cc-urgency normal">{task.priority}</span>}
                </div>

                <ol className="cc-supply-track" aria-label="Pickup progress">
                  {SUPPLY_STAGES.map((label, index) => {
                    const current = SUPPLY_STAGES.indexOf(stage);
                    const state =
                      index < current ? 'done' : index === current ? 'current' : 'todo';
                    return (
                      <li key={label} className={state}>
                        <span>{index < current ? <Check size={11} /> : index + 1}</span>
                        {label}
                      </li>
                    );
                  })}
                </ol>

                <div className="cc-feed-foot">
                  <small className="cc-stage-note">
                    {stage === 'Submitted' && '① Waiting for a volunteer to accept this pickup.'}
                    {stage === 'Accepted' && '② Accepted — collect the medicine from the pharmacy.'}
                    {stage === 'Collected' && '③ Collected — deliver it to the patient.'}
                    {stage === 'Completed' && '✓ Delivered — the patient has their medicine.'}
                  </small>
                  {canAdvance(task.status) ? (
                    <button type="button" className="cc-fulfill" onClick={() => advance(task)}>
                      {stage === 'Submitted' ? (
                        <>
                          <PackageCheck size={15} aria-hidden="true" /> Accept pickup
                        </>
                      ) : stage === 'Accepted' ? (
                        <>
                          <Truck size={15} aria-hidden="true" /> Mark collected
                        </>
                      ) : (
                        <>
                          <BadgeCheck size={15} aria-hidden="true" /> Mark delivered
                        </>
                      )}
                    </button>
                  ) : (
                    <button type="button" className="cc-fulfill" disabled>
                      <Check size={15} aria-hidden="true" /> Completed — thank you
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
