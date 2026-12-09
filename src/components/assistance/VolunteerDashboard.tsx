import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Check,
  Clock3,
  Droplets,
  Filter,
  Flame,
  HeartHandshake,
  MapPin,
  Package,
  PackageCheck,
  Plus,
  RotateCcw,
  ShoppingBasket,
  Truck,
  Undo2,
  Users,
} from 'lucide-react';
import StatusStepper from './StatusStepper';
import {
  acceptHelpTask,
  addHelpTask,
  advanceBloodRequest,
  advanceHelpTask,
  clearAllData,
  revertHelpTask,
  timeAgo,
  useAssistance,
  BLOOD_GROUPS,
  type BloodStage,
  type BloodRequest,
  type HelpTask,
  type HelpTaskCategory,
  type HelpTaskStatus,
} from './store';
import './assistance.css';

/* ---------- Small display configs ---------- */

const CATEGORY_ICON: Record<HelpTaskCategory, { Icon: typeof Truck; cls: string }> = {
  'Patient transport': { Icon: Truck, cls: 'transport' },
  'Medical supply delivery': { Icon: Package, cls: 'supply' },
  'Groceries & errands': { Icon: ShoppingBasket, cls: 'grocery' },
  'Companion & escort': { Icon: HeartHandshake, cls: 'escort' },
};

const HELP_CATEGORIES: HelpTaskCategory[] = ['Patient transport', 'Medical supply delivery', 'Groceries & errands', 'Companion & escort'];
const HELP_FILTERS: Array<'All' | HelpTaskStatus> = ['All', 'Open', 'Accepted', 'In Progress', 'Completed'];

const PILL_CLASS: Record<HelpTaskStatus, string> = {
  Open: 'open',
  Accepted: 'accepted',
  'In Progress': 'progress',
  Completed: 'completed',
};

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
 * Peer Donor Feed (filter by blood group + proximity) with one-click
 * Fulfill / Donate actions that advance the shared 4-stage stepper the
 * patient sees, plus the Community Help Board for non-medical tasks
 * (Accept Task and Accepted → In Progress → Completed).
 * Demo only: no real alerts, donors, or services are contacted.
 */
export default function VolunteerDashboard() {
  const { blood, help } = useAssistance();
  const [groupFilter, setGroupFilter] = useState('All');
  const [distanceFilter, setDistanceFilter] = useState<'any' | '2' | '5' | '10'>('any');
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [helpFilter, setHelpFilter] = useState<'All' | HelpTaskStatus>('All');
  const [flash, setFlash] = useState('');
  const [showPostForm, setShowPostForm] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<HelpTaskCategory>('Patient transport');
  const [postArea, setPostArea] = useState('');
  const [postDistance, setPostDistance] = useState('1');
  const [postTimeframe, setPostTimeframe] = useState('');
  const [postDetails, setPostDetails] = useState('');
  const [postError, setPostError] = useState('');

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

  const filtersActive = groupFilter !== 'All' || distanceFilter !== 'any' || criticalOnly;
  const fulfilledCount = blood.filter((r) => r.status === 'Delivered / Fulfilled').length;
  const criticalCount = activeFeed.filter((r) => r.urgency === 'CRITICAL').length;

  const shownTasks = useMemo(
    () => help.filter((t) => helpFilter === 'All' || t.status === helpFilter),
    [help, helpFilter]
  );
  const openTasks = help.filter((t) => t.status === 'Open').length;
  const taskCount = (s: 'All' | HelpTaskStatus) =>
    s === 'All' ? help.length : help.filter((t) => t.status === s).length;

  const handleFulfill = (req: BloodRequest) => {
    const next = advanceBloodRequest(req.id);
    if (next) {
      setFlash(`${req.patientName.startsWith('You') ? 'Your' : `${req.patientName.split(' ')[0]}’s`} request advanced to “${next}” — the patient stepper updated.`);
    }
  };

  const submitHelpTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (postTitle.trim().length < 4 || postArea.trim().length < 2 || postDetails.trim().length < 8 || postTimeframe.trim().length < 2) {
      setPostError('Please fill in every field — volunteers need enough detail to help.');
      return;
    }
    addHelpTask({
      title: postTitle,
      category: postCategory,
      details: postDetails,
      area: postArea,
      distanceKm: Number(postDistance) || 0,
      timeframe: postTimeframe,
    });
    setPostTitle('');
    setPostArea('');
    setPostDistance('1');
    setPostTimeframe('');
    setPostDetails('');
    setPostError('');
    setShowPostForm(false);
    setHelpFilter('All');
    setFlash('Help request posted to the board — volunteers can now accept it.');
  };

  const handleTaskAction = (task: HelpTask, kind: 'accept' | 'advance' | 'revert') => {
    if (kind === 'accept') acceptHelpTask(task.id);
    else if (kind === 'advance') advanceHelpTask(task.id);
    else revertHelpTask(task.id);
    if (kind === 'accept') setFlash(`You accepted “${task.title}”. The patient can see it is in progress.`);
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
              <p>Only blood requests are routed here. Responding is direct — no hospital approval gate, just the demo stepper.</p>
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

          <div className="cc-feed-meta">
            <span aria-live="polite"><Filter size={10} style={{ verticalAlign: '-1px' }} aria-hidden="true" /> Showing {shown.length} request{shown.length === 1 ? '' : 's'}{filtersActive ? ' (filtered)' : ''}</span>
            <span>Sorted by urgency, then distance</span>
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
                      {action ? (
                        <button type="button" className={`cc-fulfill ${action.cls}`} onClick={() => handleFulfill(req)}>
                          <action.Icon size={15} aria-hidden="true" /> {action.label}
                        </button>
                      ) : (
                        <button type="button" className="cc-fulfill" disabled>
                          <Check size={15} aria-hidden="true" /> Fulfilled — thank you
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ---------- Aside ---------- */}
        <aside className="workspace-aside">
          <div className="side-card guidance">
            <span className="side-icon"><HeartHandshake size={18} aria-hidden="true" /></span>
            <h3>How fulfilling works</h3>
            <ol className="cc-howto">
              <li><b>Submitted</b> — patient logs an emergency request; it appears here instantly.</li>
              <li><b>Matched</b> — you tap <i>Fulfill / Donate Blood</i>; a donor commits.</li>
              <li><b>Approved</b> — donation is verified and approved at the hospital / blood bank.</li>
              <li><b>Delivered / Fulfilled</b> — units handed over; the patient’s stepper closes.</li>
            </ol>
            <div className="guidance-note">
              Demo only. Tapping Fulfill updates this browser’s demo state — no real donor, hospital, or emergency service is contacted. Lives in danger: call 112.
            </div>
          </div>
          <div className="side-card guidance">
            <span className="side-icon"><Activity size={18} aria-hidden="true" /></span>
            <h3>Good to know</h3>
            <p>Blood requests route <b>only</b> to volunteers. Medicine, transport and emergencies go to providers — never here. Matching uses the blood group and distance filters above.</p>
            <button type="button" className="cc-reset" onClick={() => { if (window.confirm('Remove ALL blood requests and help tasks from this browser? This cannot be undone.')) { clearAllData(); setFlash('All demo data cleared. Lists are now empty.'); } }}>
              <RotateCcw size={13} aria-hidden="true" /> Clear all demo data
            </button>
          </div>
        </aside>
      </div>

      {/* ---------- Community Help Board (non-medical) ---------- */}
      <section className="workspace-panel cc-helpboard" id="help-board" aria-label="Community help board">
        <div className="panel-heading">
          <div>
            <div className="section-kicker">COMMUNITY HELP BOARD</div>
            <h2>Practical help needed near you</h2>
            <p>Non-medical support only — patient transport, supply runs, errands and escorts. Medical emergencies go to providers or 112.</p>
          </div>
          <span className="count-badge">{openTasks} open · {help.length} total</span>
        </div>
        <div className="cc-post-row">
          <button type="button" className={`cc-post-toggle${showPostForm ? ' open' : ''}`} aria-expanded={showPostForm} aria-controls="cc-post-form" onClick={() => setShowPostForm((v) => !v)}>
            <Plus size={14} aria-hidden="true" /> {showPostForm ? 'Close form' : 'Post a help request'}
          </button>
          <span className="cc-post-hint">Requests appear on this board only after you post them — nothing is pre-filled.</span>
        </div>
        {showPostForm && (
          <form id="cc-post-form" className="cc-post-form" onSubmit={submitHelpTask} aria-label="Post a help request">
            <div className="cc-post-grid">
              <div className="cc-field full">
                <label htmlFor="cc-post-title">What do you need help with?</label>
                <input id="cc-post-title" type="text" value={postTitle} onChange={(e) => { setPostTitle(e.target.value); setPostError(''); }} placeholder="e.g. Ride to dialysis on Tuesday 7:30 AM" required />
              </div>
              <div className="cc-field">
                <label htmlFor="cc-post-category">Category</label>
                <select id="cc-post-category" value={postCategory} onChange={(e) => setPostCategory(e.target.value as HelpTaskCategory)}>
                  {HELP_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="cc-field">
                <label htmlFor="cc-post-timeframe">When?</label>
                <input id="cc-post-timeframe" type="text" value={postTimeframe} onChange={(e) => { setPostTimeframe(e.target.value); setPostError(''); }} placeholder="e.g. Today, by 8 PM" required />
              </div>
              <div className="cc-field">
                <label htmlFor="cc-post-area">Area / route</label>
                <input id="cc-post-area" type="text" value={postArea} onChange={(e) => { setPostArea(e.target.value); setPostError(''); }} placeholder="e.g. Kothrud → Ruby Hall Clinic" required />
              </div>
              <div className="cc-field">
                <label htmlFor="cc-post-distance">Distance (km)</label>
                <input id="cc-post-distance" type="number" min={0} max={100} step={0.1} value={postDistance} onChange={(e) => setPostDistance(e.target.value)} aria-label="Distance in kilometres" />
              </div>
              <div className="cc-field full">
                <label htmlFor="cc-post-details">Details for the volunteer</label>
                <textarea id="cc-post-details" value={postDetails} onChange={(e) => { setPostDetails(e.target.value); setPostError(''); }} placeholder="Pickup point, contact preference, what to carry…" maxLength={240} required />
              </div>
            </div>
            {postError && <p className="cc-success" role="alert" style={{ background: '#fdeae7', borderColor: '#f5c6bc', color: '#cf4b38' }}>{postError}</p>}
            <button type="submit" className="cc-accept cc-post-submit"><HeartHandshake size={15} aria-hidden="true" /> Post to help board</button>
          </form>
        )}

        <div className="cc-chip-row" role="tablist" aria-label="Filter tasks by status">
          {HELP_FILTERS.map((f) => (
            <button key={f} type="button" role="tab" aria-selected={helpFilter === f} className={`cc-chip${helpFilter === f ? ' active' : ''}`} onClick={() => setHelpFilter(f)}>
              {f} <b>{taskCount(f)}</b>
            </button>
          ))}
        </div>

        {shownTasks.length === 0 ? (
          <div className="workspace-empty">
            <span><HeartHandshake size={25} /></span>
            <b>{help.length === 0 && helpFilter === 'All' ? 'No help requests yet' : `No tasks with status “${helpFilter}”`}</b>
            <p>{help.length === 0 && helpFilter === 'All' ? 'Post the first one with “Post a help request” above — it will appear here instantly.' : 'Switch the filter above to see other tasks.'}</p>
          </div>
        ) : (
          <div className="cc-task-grid">
            {shownTasks.map((task) => {
              const { Icon, cls } = CATEGORY_ICON[task.category];
              return (
                <article key={task.id} className={`cc-task${task.status === 'Completed' ? ' completed' : ''}`} aria-label={`${task.title}, status ${task.status}`}>
                  <div className="cc-task-top">
                    <span className={`cc-task-icon ${cls}`}><Icon size={19} aria-hidden="true" /></span>
                    <div>
                      <b>{task.title}</b>
                      <small>{task.category}</small>
                    </div>
                  </div>
                  <p>{task.details}</p>
                  <div className="cc-task-meta">
                    <span><MapPin size={11} aria-hidden="true" />{task.area} · {task.distanceKm} km</span>
                    <span><Clock3 size={11} aria-hidden="true" />{task.timeframe}</span>
                  </div>
                  <div className="cc-task-meta"><span>Posted by {task.postedBy}</span></div>

                  <div className="cc-task-foot">
                    <span className={`cc-pill ${PILL_CLASS[task.status]}`}>{task.status}</span>
                    <div className="cc-task-actions">
                      {task.status === 'Open' && (
                        <button type="button" className="cc-accept" onClick={() => handleTaskAction(task, 'accept')}>
                          <HeartHandshake size={14} aria-hidden="true" /> Accept Task
                        </button>
                      )}
                      {task.status === 'Accepted' && (
                        <button type="button" className="cc-advance" onClick={() => handleTaskAction(task, 'advance')}>
                          Start · In Progress <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      )}
                      {task.status === 'In Progress' && (
                        <button type="button" className="cc-complete" onClick={() => handleTaskAction(task, 'advance')}>
                          <Check size={14} aria-hidden="true" /> Mark Completed
                        </button>
                      )}
                      {task.status === 'Completed' && (
                        <span className="cc-task-done"><Check size={14} aria-hidden="true" /> Completed</span>
                      )}
                      {task.status !== 'Open' && (
                        <button type="button" className="cc-undo" title="Move one step back" aria-label={`Move “${task.title}” one step back`} onClick={() => handleTaskAction(task, 'revert')}>
                          <Undo2 size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {flash && <div className="toast" role="status" aria-live="polite"><Check size={16} aria-hidden="true" /> {flash}</div>}
    </div>
  );
}
