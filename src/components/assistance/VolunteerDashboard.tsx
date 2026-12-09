import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock3,
  Droplets,
  ExternalLink,
  Filter,
  Flame,
  HeartHandshake,
  MapPin,
  PackageCheck,
  Siren,
  RotateCcw,
  Users,
  Ambulance,
  Radio,
  Building2,
  Pill,
  Image as ImageIcon,
  Trash2,
  Maximize2,
  X,
} from 'lucide-react';
import StatusStepper from './StatusStepper';
import StorageInfo from '../provider/StorageInfo';
import {
  acceptAmbulanceRequest,
  advanceBloodRequest,
  clearAllData,
  clearCompletedBloodRequests,
  removeBloodRequest,
  mapsDirectionsUrl,
  timeAgo,
  useAssistance,
  BLOOD_GROUPS,
  CURRENT_VOLUNTEER,
  type BloodStage,
  type BloodRequest,
} from './store';
import {
  acceptVolunteerRequest,
  clearCompletedRequests,
  completeVolunteerRequest,
  removeRequest,
  useCareConnectState,
} from '../../state/careconnectStore';
import {
  isHealthEmergencyRequest,
  isMedicinePickupRequest,
  statusLabel,
} from '../../types/careconnect';
import './assistance.css';

/** Primary call-to-action for each stage of the 4-stage blood stepper. */
function fulfillAction(status: BloodStage): { label: string; Icon: typeof Droplets; cls: string } | null {
  switch (status) {
    case 'Submitted':
      return { label: 'Fulfill / Donate Blood', Icon: Droplets, cls: '' };
    case 'Matched':
      return { label: 'Verify & Approve Donation', Icon: BadgeCheck, cls: 'approve' };
    case 'Approved':
      return { label: 'Mark Delivered / Fulfilled', Icon: PackageCheck, cls: 'deliver' };
    default:
      return null; // Delivered / Fulfilled
  }
}

/**
 * VolunteerDashboard — Volunteer / Peer Donor view.
 * Blood donation requests ONLY: the Peer Donor Feed (filter by blood group
 * + proximity + criticality) with one-click Fulfill / Donate actions that
 * advance the shared 4-stage stepper the patient sees.
 * Community help requests live on the patient dashboard (Help Board).
 */
export default function VolunteerDashboard() {
  const { blood } = useAssistance();
  const { requests } = useCareConnectState();
  const [groupFilter, setGroupFilter] = useState('All');
  const [distanceFilter, setDistanceFilter] = useState<'any' | '2' | '5' | '10'>('any');
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [flash, setFlash] = useState('');
  /** Full-size attachment viewer: { src, name }. */
  const [viewer, setViewer] = useState<{ src: string; name: string } | null>(null);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(''), 4200);
    return () => window.clearTimeout(t);
  }, [flash]);

  const activeFeed = useMemo(
    () => blood.filter((r) => r.status !== 'Delivered / Fulfilled'),
    [blood]
  );

  const shown = useMemo(() => {
    const maxDistance = distanceFilter === 'any' ? Infinity : Number(distanceFilter);
    return [...blood]
      .filter((r) => (groupFilter === 'All' || r.bloodGroup === groupFilter))
      .filter((r) => r.distanceKm <= maxDistance)
      .filter((r) => !criticalOnly || r.urgency === 'CRITICAL')
      .sort((a, b) => {
        const aDone = a.status === 'Delivered / Fulfilled' ? 1 : 0;
        const bDone = b.status === 'Delivered / Fulfilled' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        if (a.urgency !== b.urgency) return a.urgency === 'CRITICAL' ? -1 : 1;
        return a.distanceKm - b.distanceKm;
      });
  }, [blood, groupFilter, distanceFilter, criticalOnly]);

  /** Health-emergency call-outs a volunteer can respond to (routed to providers too). */
  const emergencyRequests = useMemo(
    () =>
      requests
        .filter((request) => isHealthEmergencyRequest(request))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [requests],
  );

  /** Medicine pickups routed to volunteers (prescription/receipt photo optional). */
  const pickupRequests = useMemo(
    () =>
      requests
        .filter((request) => isMedicinePickupRequest(request))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [requests],
  );

  const deleteRequestEntry = (id: string, label: string) => {
    if (window.confirm(`Remove this ${label} entry? This cannot be undone.`)) {
      removeRequest(id);
      setFlash('Entry removed.');
    }
  };

  const clearOldRequests = () => {
    if (!window.confirm('Remove all completed requests and delivered blood requests from this browser?')) return;
    const doneRequests = clearCompletedRequests();
    const doneBlood = clearCompletedBloodRequests();
    setFlash(`Cleared ${doneRequests + doneBlood} completed entr${doneRequests + doneBlood === 1 ? 'y' : 'ies'}.`);
  };

  const respondToPickup = (id: string, patient: string) => {
    const ok = acceptVolunteerRequest(id, CURRENT_VOLUNTEER.name);
    setFlash(
      ok
        ? `Pickup accepted — collect ${patient}'s medicine and deliver it.`
        : 'Another volunteer already accepted this pickup.',
    );
  };

  const respondToEmergency = (id: string, patient: string) => {
    const ok = acceptVolunteerRequest(id, CURRENT_VOLUNTEER.name);
    setFlash(
      ok
        ? `You are responding to ${patient}'s emergency. Head to the location shown.`
        : 'Another volunteer already accepted this emergency.',
    );
  };

  const ambulanceRequests = useMemo(
    () => blood.filter((r) => r.ambulanceRequest),
    [blood],
  );

  const filtersActive = groupFilter !== 'All' || distanceFilter !== 'any' || criticalOnly;
  const fulfilledCount = blood.filter((r) => r.status === 'Delivered / Fulfilled').length;
  const criticalCount = activeFeed.filter((r) => r.urgency === 'CRITICAL').length;

  const handleFulfill = (req: BloodRequest) => {
    const next = advanceBloodRequest(req.id);
    if (next) {
      setFlash(`${req.patientName.startsWith('You') ? 'Your' : `${req.patientName.split(' ')[0]}’s`} request advanced to “${next}” — the patient stepper updated.`);
    }
  };

  return (
    <div className="workspace">
      {/* ---------- Workspace header ---------- */}
      <div className="welcome">
        <div>
          <div className="eyebrow"><span /> COMMUNITY RESPONSE</div>
          <h1>Make a difference today. <span>✦</span></h1>
          <p>Connect blood donors with patients who need them — directly, peer to peer.</p>
        </div>
        <div className="workspace-badge"><Users size={18} aria-hidden="true" /> Volunteer dashboard</div>
      </div>

      <div className="workspace-hero volunteer-hero">
        <div>
          <div className="hero-label"><Droplets size={15} aria-hidden="true" /> EVERY DONATION MATTERS</div>
          <h2>Be there when it matters most.</h2>
          <p>Review emergency blood requests from patients near you and respond without hospital mediation. One tap advances the patient’s live status stepper.</p>
          <a href="#donor-feed">View incoming requests <ArrowRight size={15} aria-hidden="true" /></a>
        </div>
        <div className="workspace-hero-icon"><Droplets size={86} strokeWidth={1} aria-hidden="true" /></div>
      </div>

      {/* ---------- Stats ---------- */}
      <div className="stat-grid">
        <div><span className="stat-icon mint"><Droplets size={20} /></span><div><small>ACTIVE REQUESTS</small><b>{activeFeed.length}</b><p>Blood requests awaiting a donor</p></div></div>
        <div><span className="stat-icon peach"><Flame size={20} /></span><div><small>CRITICAL NOW</small><b>{criticalCount}</b><p>Need blood urgently</p></div></div>
        <div><span className="stat-icon lavender"><Check size={20} /></span><div><small>FULFILLED</small><b>{fulfilledCount}</b><p>Requests completed end-to-end</p></div></div>
      </div>

      <div className="workspace-layout">
        {/* ---------- Peer Donor Feed ---------- */}
        <section className="workspace-panel" id="donor-feed" aria-label="Peer donor feed">
          <div className="panel-heading">
            <div>
              <div className="section-kicker">PEER DONOR FEED</div>
              <h2>Active blood requests</h2>
              <p>Only blood requests are routed here. Responding is direct — no hospital approval gate, just the response stepper.</p>
            </div>
            <span className="count-badge">{shown.length} of {blood.length}</span>
          </div>

          <div className="cc-feed-filters" role="group" aria-label="Filter blood requests">
            <span className="cc-filter">
              <Droplets size={14} aria-hidden="true" />
              <select aria-label="Filter by blood group" value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
                <option>All</option>
                {BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </span>
            <span className="cc-filter">
              <MapPin size={14} aria-hidden="true" />
              <select aria-label="Filter by proximity" value={distanceFilter} onChange={(e) => setDistanceFilter(e.target.value as typeof distanceFilter)}>
                <option value="any">Any distance</option>
                <option value="2">Within 2 km</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
              </select>
            </span>
            <button type="button" className={`cc-critical-toggle${criticalOnly ? ' on' : ''}`} aria-pressed={criticalOnly} onClick={() => setCriticalOnly((v) => !v)}>
              <Flame size={13} aria-hidden="true" /> Critical only
            </button>
            {filtersActive && (
              <button type="button" className="cc-clear-filters" onClick={() => { setGroupFilter('All'); setDistanceFilter('any'); setCriticalOnly(false); }}>
                Clear filters
              </button>
            )}
          </div>

          <div className="cc-pickup-panel" id="medicine-pickups" aria-label="Medicine pickup requests">
            <div className="cc-ambulance-head">
              <span className="cc-pickup-icon"><Pill size={17} aria-hidden="true" /></span>
              <div>
                <b>Medicine pickup requests</b>
                <small>Collect prescriptions from the pharmacy and deliver them to the patient. Photos from the doctor are shown below.</small>
              </div>
            </div>
            {pickupRequests.length === 0 ? (
              <p className="cc-ambulance-empty">No medicine pickups requested right now.</p>
            ) : (
              <div className="cc-ambulance-list">
                {pickupRequests.map((req) => {
                  const accepted = Boolean(req.acceptedBy);
                  const done = statusLabel(req.status) === 'Completed';
                  const isMine = req.acceptedBy === CURRENT_VOLUNTEER.name;
                  return (
                    <div key={req.id} className={`cc-ambulance-row${accepted ? ' accepted' : ''}`}>
                      <div className="cc-ambulance-row-main">
                        <span className="cc-pickup-dot"><Pill size={16} aria-hidden="true" /></span>
                        <div>
                          <b>{req.patientName || 'Alex Morgan'} · {req.type}</b>
                          <small><MapPin size={11} aria-hidden="true" /> {req.location}</small>
                          {req.details && <small>{req.details}</small>}
                          {req.message && <small>“{req.message}”</small>}
                          {req.attachmentData && (
                            <button
                              type="button"
                              className="cc-attachment-link"
                              onClick={() => setViewer({ src: req.attachmentData!, name: req.attachmentName || 'Prescription / receipt photo' })}
                            >
                              <ImageIcon size={11} aria-hidden="true" />
                              {req.attachmentName || 'Prescription / receipt photo'}
                            </button>
                          )}
                          {req.providerNote && <small className="cc-live-status">{req.providerNote}</small>}
                        </div>
                      </div>
                      {req.attachmentData && (
                        <button
                          type="button"
                          className="cc-attachment-thumb"
                          title="View full-size photo"
                          aria-label={`View ${req.attachmentName || 'attached photo'} full size`}
                          onClick={() => setViewer({ src: req.attachmentData!, name: req.attachmentName || 'Prescription / receipt photo' })}
                        >
                          <img src={req.attachmentData} alt={req.attachmentName || 'Prescription or receipt attached by the patient'} />
                          <span className="cc-attachment-zoom"><Maximize2 size={11} aria-hidden="true" /> View</span>
                        </button>
                      )}
                      <div className="cc-ambulance-row-actions">
                        {done ? (
                          <span className="cc-ambulance-accepted">Delivered</span>
                        ) : accepted ? (
                          <>
                            <span className="cc-ambulance-accepted">
                              {isMine ? 'You accepted this pickup' : `Accepted by ${req.acceptedBy}`}
                            </span>
                            <button
                              type="button"
                              className="cc-fulfill deliver"
                              onClick={() => { completeVolunteerRequest(req.id); setFlash('Pickup marked delivered.'); }}
                            >
                              <Check size={15} aria-hidden="true" /> Mark delivered
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="cc-fulfill"
                            onClick={() => respondToPickup(req.id, req.patientName || 'the patient')}
                          >
                            <Pill size={15} aria-hidden="true" /> Accept pickup
                          </button>
                        )}
                        {typeof req.lat === 'number' && typeof req.lng === 'number' && (
                          <a className="cc-map-inline" href={mapsDirectionsUrl(req.lat, req.lng)} target="_blank" rel="noreferrer">
                            <ExternalLink size={10} aria-hidden="true" /> Navigate
                          </a>
                        )}
                        <button
                          type="button"
                          className="cc-remove-entry"
                          onClick={() => deleteRequestEntry(req.id, 'medicine pickup')}
                        >
                          <Trash2 size={11} aria-hidden="true" /> Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="cc-emergency-panel" id="emergency-calls" aria-label="Health emergency call-outs">
            <div className="cc-ambulance-head">
              <span className="cc-emergency-icon"><Siren size={17} aria-hidden="true" /></span>
              <div>
                <b>Health emergency call-outs</b>
                <small>Patients needing urgent help. Accept one and respond on site — providers see your response too.</small>
              </div>
            </div>
            {emergencyRequests.length === 0 ? (
              <p className="cc-ambulance-empty">No health emergency call-outs right now.</p>
            ) : (
              <div className="cc-ambulance-list">
                {emergencyRequests.map((req) => {
                  const accepted = /accepted by/i.test(req.providerNote || '');
                  const done = statusLabel(req.status) === 'Completed';
                  return (
                    <div key={req.id} className={`cc-ambulance-row${accepted ? ' accepted' : ''}`}>
                      <div className="cc-ambulance-row-main">
                        <span className="cc-emergency-dot"><Siren size={16} aria-hidden="true" /></span>
                        <div>
                          <b>{req.patientName || 'Alex Morgan'} · {req.type}</b>
                          <small><MapPin size={11} aria-hidden="true" /> {req.location}</small>
                          {req.details && <small>{req.details}</small>}
                          {req.message && <small>“{req.message}”</small>}
                          {req.providerNote && <small className="cc-live-status">{req.providerNote}</small>}
                        </div>
                      </div>
                      <div className="cc-ambulance-row-actions">
                        {done ? (
                          <span className="cc-ambulance-accepted">Completed</span>
                        ) : accepted ? (
                          <>
                            <span className="cc-ambulance-accepted">Responding</span>
                            <button
                              type="button"
                              className="cc-fulfill deliver"
                              onClick={() => { completeVolunteerRequest(req.id); setFlash('Emergency marked completed.'); }}
                            >
                              <Check size={15} aria-hidden="true" /> Mark completed
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="cc-fulfill"
                            onClick={() => respondToEmergency(req.id, req.patientName || 'the patient')}
                          >
                            <Siren size={15} aria-hidden="true" /> Accept & respond
                          </button>
                        )}
                        {typeof req.lat === 'number' && typeof req.lng === 'number' && (
                          <a className="cc-map-inline" href={mapsDirectionsUrl(req.lat, req.lng)} target="_blank" rel="noreferrer">
                            <ExternalLink size={10} aria-hidden="true" /> Navigate
                          </a>
                        )}
                        <button
                          type="button"
                          className="cc-remove-entry"
                          onClick={() => deleteRequestEntry(req.id, 'health emergency')}
                        >
                          <Trash2 size={11} aria-hidden="true" /> Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="cc-ambulance-panel" aria-label="Emergency transport requests">
            <div className="cc-ambulance-head">
              <span className="cc-ambulance-icon"><Ambulance size={17} aria-hidden="true" /></span>
              <div>
                <b>Emergency transport dispatch</b>
                <small>
                  {CURRENT_VOLUNTEER.hasAmbulance
                    ? `You have an ambulance (${CURRENT_VOLUNTEER.vehicle}). Accept a patient pickup — you will drive them to their hospital.`
                    : 'Only volunteers with an ambulance can accept patient pickups. You can still fulfill blood requests below.'}
                </small>
              </div>
            </div>
            {ambulanceRequests.length === 0 ? (
              <p className="cc-ambulance-empty">No ambulance pickups requested right now.</p>
            ) : (
              <div className="cc-ambulance-list">
                {ambulanceRequests.map((req) => {
                  const accepted = Boolean(req.acceptedBy);
                  const isMine = req.acceptedBy === CURRENT_VOLUNTEER.name;
                  return (
                    <div key={req.id} className={`cc-ambulance-row${accepted ? ' accepted' : ''}`}>
                      <div className="cc-ambulance-row-main">
                        <span className={`cc-blood-dot${req.urgency === 'CRITICAL' ? ' critical' : ''}`}>{req.bloodGroup}</span>
                        <div>
                          <b>{req.patientName}</b>
                          <small>
                            <Building2 size={11} aria-hidden="true" /> {req.hospitalName || req.hospital} · {req.hospital}
                          </small>
                          <small>
                            <MapPin size={11} aria-hidden="true" /> Patient location:{' '}
                            {typeof req.liveLat === 'number' && typeof req.liveLng === 'number'
                              ? `live (${req.liveLat.toFixed(4)}, ${req.liveLng.toFixed(4)})${req.liveUpdatedAt ? ` · ${timeAgo(req.liveUpdatedAt)}` : ''}`
                              : req.liveSharing
                                ? 'sharing — waiting for a reading'
                                : 'not shared yet'}
                          </small>
                        </div>
                      </div>
                      <div className="cc-ambulance-row-actions">
                        {accepted ? (
                          <>
                            <span className="cc-ambulance-accepted">
                              {isMine ? 'You accepted this pickup' : `Accepted by ${req.acceptedBy}`}
                            </span>
                            {typeof req.liveLat === 'number' && typeof req.liveLng === 'number' && (
                              <a className="cc-map-inline" href={mapsDirectionsUrl(req.liveLat, req.liveLng)} target="_blank" rel="noreferrer">
                                <ExternalLink size={10} aria-hidden="true" /> Navigate to patient
                              </a>
                            )}
                            <a className="cc-map-inline" href={mapsDirectionsUrl(req.lat ?? 0, req.lng ?? 0)} target="_blank" rel="noreferrer">
                              <ExternalLink size={10} aria-hidden="true" /> Drop-off
                            </a>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="cc-fulfill"
                            disabled={!CURRENT_VOLUNTEER.hasAmbulance}
                            onClick={() => {
                              const ok = acceptAmbulanceRequest(req.id, CURRENT_VOLUNTEER.name);
                              setFlash(ok
                                ? `Pickup accepted — take ${req.patientName} to ${req.hospitalName || req.hospital}.`
                                : 'That pickup was already accepted.');
                            }}
                          >
                            <Ambulance size={15} aria-hidden="true" /> Accept & take patient to hospital
                          </button>
                        )}
                        {req.liveSharing && typeof req.liveLat === 'number' && typeof req.liveLng === 'number' && (
                          <span className="cc-live-dot"><Radio size={10} aria-hidden="true" /> live</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="cc-feed-meta">
            <span aria-live="polite"><Filter size={10} style={{ verticalAlign: '-1px' }} aria-hidden="true" /> Showing {shown.length} request{shown.length === 1 ? '' : 's'}{filtersActive ? ' (filtered)' : ''}</span>
            <span className="cc-feed-meta-actions">
              <span>Sorted by urgency, then distance</span>
              <button type="button" className="cc-clear-old" onClick={clearOldRequests}>
                <Trash2 size={11} aria-hidden="true" /> Remove old entries
              </button>
            </span>
          </div>

          {shown.length === 0 ? (
            blood.length === 0 ? (
              <div className="workspace-empty">
                <span><Droplets size={25} /></span>
                <b>No blood requests yet</b>
                <p>When a patient submits an emergency request, it appears here instantly. Switch to the Patient view (top-right) and add one.</p>
              </div>
            ) : (
              <div className="workspace-empty">
                <span><Droplets size={25} /></span>
                <b>No requests match these filters</b>
                <p>Try widening the distance or clearing the blood group / critical filter.</p>
              </div>
            )
          ) : (
            <div className="cc-feed-list">
              {shown.map((req) => {
                const action = fulfillAction(req.status);
                const isCritical = req.urgency === 'CRITICAL';
                const mineReq = req.mine;
                return (
                  <article key={req.id} className={`cc-feed-card${isCritical ? ' critical' : ''}`} aria-label={`${req.bloodGroup} request by ${req.patientName}, ${req.units} units, status ${req.status}`}>
                    <div className="cc-feed-top">
                      <span className={`cc-blood-dot${isCritical ? ' critical' : ''}`}>{req.bloodGroup}</span>
                      <div className="cc-feed-id">
                        <b>{req.patientName}{mineReq && <span className="cc-mine-tag">You requested</span>}</b>
                        <small>
                          <span><MapPin size={11} aria-hidden="true" />{req.hospital} · {req.distanceKm} km</span>
                          {typeof req.lat === 'number' && typeof req.lng === 'number' && (
                            <a className="cc-map-inline" href={mapsDirectionsUrl(req.lat, req.lng)} target="_blank" rel="noreferrer">
                              <ExternalLink size={10} aria-hidden="true" />Directions
                            </a>
                          )}
                          <span><Clock3 size={11} aria-hidden="true" />{timeAgo(req.createdAt)}</span>
                        </small>
                      </div>
                      <div className="cc-units-needed"><b>{req.units}</b><small>unit{req.units === 1 ? '' : 's'}</small></div>
                    </div>

                    {req.message && <p className="cc-feed-msg">“{req.message}”</p>}

                    <div className="cc-req-status-line">
                      <span className={`cc-urgency ${isCritical ? 'critical' : 'normal'}`}>{isCritical && <Flame size={11} aria-hidden="true" />}{req.urgency}</span>
                      <span className="cc-stage-pill">{req.status}</span>
                    </div>
                    <StatusStepper status={req.status} compact />

                    <div className="cc-feed-foot">
                      <small className="cc-stage-note">
                        {req.status === 'Submitted' && '① Awaiting a volunteer donor to commit.'}
                        {req.status === 'Matched' && '② Donor matched — verify & approve the donation.'}
                        {req.status === 'Approved' && '③ Approved — hand over and mark delivered.'}
                        {req.status === 'Delivered / Fulfilled' && '✓ Fulfilled — patient has been served.'}
                      </small>
                      <span className="cc-feed-foot-actions">
                        {action ? (
                          <button type="button" className={`cc-fulfill ${action.cls}`} onClick={() => handleFulfill(req)}>
                            <action.Icon size={15} aria-hidden="true" /> {action.label}
                          </button>
                        ) : (
                          <button type="button" className="cc-fulfill" disabled>
                            <Check size={15} aria-hidden="true" /> Fulfilled — thank you
                          </button>
                        )}
                        <button
                          type="button"
                          className="cc-remove-entry"
                          onClick={() => {
                            if (window.confirm('Remove this blood request entry? This cannot be undone.')) {
                              removeBloodRequest(req.id);
                              setFlash('Entry removed.');
                            }
                          }}
                        >
                          <Trash2 size={11} aria-hidden="true" /> Remove
                        </button>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ---------- Aside ---------- */}
        <aside className="workspace-aside" id="response-guide">
          <div className="side-card guidance">
            <span className="side-icon"><HeartHandshake size={18} aria-hidden="true" /></span>
            <h3>How fulfilling works</h3>
            <ol className="cc-howto">
              <li><b>Submitted</b> — patient logs an emergency request; it appears here instantly.</li>
              <li><b>Matched</b> — you tap <i>Fulfill / Donate Blood</i>; a donor commits.</li>
              <li><b>Approved</b> — donation is verified and approved at the hospital / blood bank.</li>
              <li><b>Delivered / Fulfilled</b> — units handed over; the patient’s stepper closes.</li>
            </ol>
          </div>
          <div className="side-card guidance">
            <span className="side-icon"><Activity size={18} aria-hidden="true" /></span>
            <h3>Good to know</h3>
            <p>Blood requests route <b>only</b> to volunteers. Medicine pickups and health emergencies go to providers — never here. Practical community help lives on the <b>patient dashboard’s Help Board</b>. Matching uses the blood group and distance filters above.</p>
            <button type="button" className="cc-reset" onClick={() => { if (window.confirm('Remove ALL blood requests and help tasks from this browser? This cannot be undone.')) { clearAllData(); setFlash('All data cleared. Lists are now empty.'); } }}>
              <RotateCcw size={13} aria-hidden="true" /> Clear all data
            </button>
          </div>
          <StorageInfo />
        </aside>
      </div>

      {viewer && (
        <div className="overlay" onClick={() => setViewer(null)} role="dialog" aria-modal="true" aria-label="Attached photo">
          <div className="cc-viewer" onClick={(e) => e.stopPropagation()}>
            <div className="cc-viewer-head">
              <b><ImageIcon size={14} aria-hidden="true" /> {viewer.name}</b>
              <button type="button" className="close" onClick={() => setViewer(null)} aria-label="Close photo">
                <X size={18} />
              </button>
            </div>
            <img src={viewer.src} alt={viewer.name} />
          </div>
        </div>
      )}

      {flash && <div className="toast" role="status" aria-live="polite"><Check size={16} aria-hidden="true" /> {flash}</div>}
    </div>
  );
}
