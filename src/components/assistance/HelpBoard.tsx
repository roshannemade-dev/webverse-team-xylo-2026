import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock3,
  ExternalLink,
  HeartHandshake,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Package,
  Plus,
  ShoppingBasket,
  Truck,
  Undo2,
  X,
} from 'lucide-react';
import {
  acceptHelpTask,
  addHelpTask,
  advanceHelpTask,
  revertHelpTask,
  mapsDirectionsUrl,
  mapsEmbedSrc,
  mapsOpenUrl,
  useAssistance,
  type HelpTaskCategory,
  type HelpTaskStatus,
} from './store';
import { useGpsCapture } from './geo';
import './assistance.css';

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

/**
 * HelpBoard — Patient view (Community Help Board, non-medical).
 * Patients post practical help requests (transport, supply runs, errands,
 * escorts). Tapping "Use my current location" auto-writes the address into
 * the form — no manual typing. The board tracks each request through
 * Open → Accepted → In Progress → Completed.
 * Strictly non-medical; medical emergencies route to providers / 112.
 */
export default function HelpBoard() {
  const { help } = useAssistance();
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
  const { coords: postCoords, locating: postLocating, error: postLocError, capture, reset } = useGpsCapture();
  const [postPreview, setPostPreview] = useState('');

  // Debounce the typed area into the map preview query (skipped once GPS is attached)
  useEffect(() => {
    if (postCoords) return;
    const t = window.setTimeout(() => setPostPreview(postArea.trim()), 700);
    return () => window.clearTimeout(t);
  }, [postArea, postCoords]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(''), 4200);
    return () => window.clearTimeout(t);
  }, [flash]);

  const captureLocation = () =>
    capture((address) => {
      setPostArea(address); // auto-write the readable address — no manual typing
      setPostError('');
    });

  const shownTasks = useMemo(
    () => help.filter((t) => helpFilter === 'All' || t.status === helpFilter),
    [help, helpFilter]
  );
  const openTasks = help.filter((t) => t.status === 'Open').length;
  const taskCount = (s: 'All' | HelpTaskStatus) =>
    s === 'All' ? help.length : help.filter((t) => t.status === s).length;

  const submitHelpTask = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (postTitle.trim().length < 4 || postTimeframe.trim().length < 2 || postDetails.trim().length < 8) {
      setPostError('Please fill in title, when, and details so volunteers know what to expect.');
      return;
    }
    if (postArea.trim().length < 2) {
      setPostError('Add the area / route — or tap “Use my current location” to auto-fill it.');
      return;
    }
    addHelpTask({
      title: postTitle,
      category: postCategory,
      details: postDetails,
      area: postArea,
      distanceKm: Number(postDistance) || 0,
      timeframe: postTimeframe,
      lat: postCoords?.lat,
      lng: postCoords?.lng,
    });
    setPostTitle('');
    setPostArea('');
    setPostDistance('1');
    setPostTimeframe('');
    setPostDetails('');
    reset();
    setPostPreview('');
    setPostError('');
    setShowPostForm(false);
    setHelpFilter('All');
    setFlash('Help request posted to the board — a volunteer can now accept it.');
  };

  const taskAction = (id: string, kind: 'accept' | 'advance' | 'revert') => {
    if (kind === 'accept') acceptHelpTask(id);
    else if (kind === 'advance') advanceHelpTask(id);
    else revertHelpTask(id);
  };

  return (
    <section className="section cc-helpboard" id="help-board" aria-label="Community help board">
      <div className="section-heading">
        <div>
          <div className="section-kicker">COMMUNITY HELP BOARD</div>
          <h2>Need practical help?</h2>
          <p>Post a non-medical request — patient transport, supply runs, errands, escorts — and track it from Open to Completed. Not for medical emergencies (call 112).</p>
        </div>
        <span className="count-badge">{openTasks} open · {help.length} total</span>
      </div>

      <div className="cc-post-row">
        <button type="button" className={`cc-post-toggle${showPostForm ? ' open' : ''}`} aria-expanded={showPostForm} aria-controls="cc-post-form" onClick={() => setShowPostForm((v) => !v)}>
          <Plus size={14} aria-hidden="true" /> {showPostForm ? 'Close form' : 'Post a help request'}
        </button>
        <span className="cc-post-hint">Appears on the board only after you post it — nothing is pre-filled.</span>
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
            <div className="cc-field full">
              <label htmlFor="cc-post-area">Area / route</label>
              <input id="cc-post-area" type="text" value={postArea} onChange={(e) => { setPostArea(e.target.value); setPostError(''); }} placeholder="e.g. Kothrud → Ruby Hall Clinic — or auto-fill with GPS" aria-describedby="cc-post-map-hint" />
              <div className="cc-map-actions" id="cc-post-map-hint">
                <button type="button" className="cc-map-btn" onClick={captureLocation} disabled={postLocating}>
                  <LocateFixed size={13} aria-hidden="true" /> {postLocating ? 'Locating…' : 'Use my current location'}
                </button>
                <a
                  className="cc-map-btn ghost"
                  href={mapsOpenUrl(postCoords ? { lat: postCoords.lat, lng: postCoords.lng } : { query: postArea || 'hospital near me' })}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MapIcon size={13} aria-hidden="true" /> Open in Google Maps <ExternalLink size={11} aria-hidden="true" />
                </a>
                {postCoords && (
                  <button type="button" className="cc-map-clear" onClick={() => { reset(); setPostPreview(''); }}>
                    <X size={12} aria-hidden="true" /> Clear GPS
                  </button>
                )}
              </div>
              {postLocError && <p className="cc-map-error" role="alert">{postLocError}</p>}
              {(postCoords || postPreview.length >= 3) && (
                <figure className="cc-map-preview">
                  <iframe
                    key={postCoords ? 'gps' : postPreview}
                    title={postCoords ? 'Captured location on Google Maps' : `Google Maps preview of ${postPreview}`}
                    src={mapsEmbedSrc(postCoords ? { lat: postCoords.lat, lng: postCoords.lng } : { query: postPreview })}
                    width="100%"
                    height="168"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                  <figcaption>
                    {postCoords ? (
                      <><b>GPS captured</b> — address auto-filled above, coordinates attached ({postCoords.lat.toFixed(5)}, {postCoords.lng.toFixed(5)}).{' '}
                        <a href={mapsOpenUrl({ lat: postCoords.lat, lng: postCoords.lng })} target="_blank" rel="noreferrer">Open in Google Maps</a></>
                    ) : (
                      <>Map preview for “<b>{postPreview}</b>” — check the pin before posting.{' '}
                        <a href={mapsOpenUrl({ query: postPreview })} target="_blank" rel="noreferrer">Open in Google Maps</a></>
                    )}
                  </figcaption>
                </figure>
              )}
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
        <div className="cc-help-empty">
          <HeartHandshake size={25} aria-hidden="true" />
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
                  {typeof task.lat === 'number' && typeof task.lng === 'number' && (
                    <a className="cc-map-inline" href={mapsDirectionsUrl(task.lat, task.lng)} target="_blank" rel="noreferrer">
                      <ExternalLink size={10} aria-hidden="true" />Directions
                    </a>
                  )}
                  <span><Clock3 size={11} aria-hidden="true" />{task.timeframe}</span>
                </div>
                <div className="cc-task-meta"><span>Posted by {task.postedBy}</span></div>

                <div className="cc-task-foot">
                  <span className={`cc-pill ${PILL_CLASS[task.status]}`}>{task.status}</span>
                  <div className="cc-task-actions">
                    {task.status === 'Open' && (
                      <button type="button" className="cc-accept" onClick={() => taskAction(task.id, 'accept')}>
                        <HeartHandshake size={14} aria-hidden="true" /> Accept Task
                      </button>
                    )}
                    {task.status === 'Accepted' && (
                      <button type="button" className="cc-advance" onClick={() => taskAction(task.id, 'advance')}>
                        Start · In Progress <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    )}
                    {task.status === 'In Progress' && (
                      <button type="button" className="cc-complete" onClick={() => taskAction(task.id, 'advance')}>
                        <Check size={14} aria-hidden="true" /> Mark Completed
                      </button>
                    )}
                    {task.status === 'Completed' && (
                      <span className="cc-task-done"><Check size={14} aria-hidden="true" /> Completed</span>
                    )}
                    {task.status !== 'Open' && (
                      <button type="button" className="cc-undo" title="Move one step back" aria-label={`Move “${task.title}” one step back`} onClick={() => taskAction(task.id, 'revert')}>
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

      {flash && <div className="toast" role="status" aria-live="polite"><Check size={16} aria-hidden="true" /> {flash}</div>}
    </section>
  );
}
