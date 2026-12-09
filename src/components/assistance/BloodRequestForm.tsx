import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Droplets,
  Flame,
  MapPin,
  Map as MapIcon,
  LocateFixed,
  ExternalLink,
  X,
  Minus,
  Plus,
  MessageCircle,
  History,
  Building2,
  Ambulance,
  Radio,
} from 'lucide-react';
import StatusStepper from './StatusStepper';
import { useGpsCapture, useLiveLocation } from './geo';
import {
  addBloodRequest,
  setLiveSharing,
  updateLiveLocation,
  useAssistance,
  BLOOD_GROUPS,
  mapsEmbedSrc,
  mapsOpenUrl,
  timeAgo,
  type BloodUrgency,
} from './store';
import './assistance.css';

/**
 * BloodRequestForm — Patient view (Emergency Blood Requests module).
 * Patients log an urgent blood request (status starts as 'Submitted') and
 * track their active requests on the shared 4-stage stepper, in real time.
 */
export default function BloodRequestForm() {
  const { blood } = useAssistance();
  const [bloodGroup, setBloodGroup] = useState('');
  const [units, setUnits] = useState(1);
  const [hospital, setHospital] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [ambulanceRequest, setAmbulanceRequest] = useState(true);
  const [urgency, setUrgency] = useState<BloodUrgency>('Normal');
  const [message, setMessage] = useState('');
  const [successAt, setSuccessAt] = useState<number | null>(null);
  const [error, setError] = useState('');
  const { coords, locating, error: locError, capture, reset: resetGps } = useGpsCapture();
  const liveLocation = useLiveLocation();
  const [previewQuery, setPreviewQuery] = useState('');

  // Debounce the typed location into the Google Maps preview query
  useEffect(() => {
    if (coords) return;
    const t = window.setTimeout(() => setPreviewQuery(hospital.trim()), 700);
    return () => window.clearTimeout(t);
  }, [hospital, coords]);

  const mine = useMemo(
    () => blood.filter((r) => r.mine).sort((a, b) => b.createdAt - a.createdAt),
    [blood]
  );

  useEffect(() => {
    if (!successAt) return;
    const t = window.setTimeout(() => setSuccessAt(null), 6000);
    return () => window.clearTimeout(t);
  }, [successAt]);

  const clampUnits = (value: number) => Math.min(10, Math.max(1, Math.round(value) || 1));

  // GPS capture — auto-writes the reverse-geocoded address into the text field
  const captureLocation = () =>
    capture((address) => {
      setHospital(address);
      setError('');
    });

  /** Share the patient's live location on the newest request (streamed to volunteers). */
  const shareLiveLocation = (requestId: string) =>
    liveLocation.start((next) => updateLiveLocation(requestId, next.lat, next.lng));

  const resetLiveLocation = () => liveLocation.stop();

  const stopLiveLocation = (requestId: string) => {
    liveLocation.stop();
    setLiveSharing(requestId, false);
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!bloodGroup) {
      setError('Please choose a blood group — donors filter by it.');
      return;
    }
    const hospitalFinal = hospital.trim() || (coords ? `GPS location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : '');
    if (hospitalFinal.length < 3) {
      setError('Add the hospital address / location — or tap “Use my current location”.');
      return;
    }
    if (hospitalName.trim().length < 2) {
      setError('Enter the hospital name — responders need to know where to take the patient.');
      return;
    }
    const created = addBloodRequest({
      bloodGroup,
      units,
      hospital: hospitalFinal,
      hospitalName: hospitalName.trim(),
      urgency,
      message,
      ambulanceRequest,
      lat: coords?.lat,
      lng: coords?.lng,
    });
    // Seed the live-location reading so the volunteer has a pin immediately.
    if (coords) setLiveSharing(created.id, true, coords);
    setBloodGroup('');
    setUnits(1);
    setHospital('');
    setHospitalName('');
    setUrgency('Normal');
    setMessage('');
    resetGps();
    resetLiveLocation();
    setPreviewQuery('');
    setError('');
    setSuccessAt(Date.now());
  };

  return (
    <div className="cc-patient-grid">
      {/* ---------- Emergency request form ---------- */}
      <form className="cc-card cc-form-card" onSubmit={submit} aria-label="Emergency blood request form">
        <div className="cc-form-head">
          <span className="cc-form-icon"><Droplets size={22} /></span>
          <div>
            <div className="cc-card-kicker">EMERGENCY · BLOOD REQUEST</div>
            <h3>Request emergency blood</h3>
          </div>
        </div>
        <p className="cc-form-sub">
          Logged instantly as <b>Submitted</b> and routed to volunteers on the Peer Donor Feed.
          No hospital mediation — a community donor can respond directly.
        </p>

        <div className="cc-form-grid">
          <div className="cc-field">
            <label htmlFor="cc-blood-group">Blood group</label>
            <select
              id="cc-blood-group"
              value={bloodGroup}
              onChange={(e) => { setBloodGroup(e.target.value); setError(''); }}
              required
            >
              <option value="" disabled>Select group…</option>
              {BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          <div className="cc-field">
            <span className="cc-field-label" id="cc-units-label">Units required</span>
            <div className="cc-units" role="group" aria-labelledby="cc-units-label">
              <button type="button" aria-label="Decrease units" onClick={() => setUnits((u) => clampUnits(u - 1))}><Minus size={15} /></button>
              <input
                type="number"
                min={1}
                max={10}
                value={units}
                aria-label="Units required"
                onChange={(e) => setUnits(clampUnits(Number(e.target.value)))}
              />
              <button type="button" aria-label="Increase units" onClick={() => setUnits((u) => clampUnits(u + 1))}><Plus size={15} /></button>
            </div>
          </div>

          <div className="cc-field full">
            <span className="cc-field-label">Emergency transport</span>
            <label className="cc-ambulance-toggle" htmlFor="cc-ambulance">
              <input
                id="cc-ambulance"
                type="checkbox"
                checked={ambulanceRequest}
                onChange={(e) => setAmbulanceRequest(e.target.checked)}
              />
              <span className="cc-ambulance-body">
                <b><Ambulance size={14} aria-hidden="true" /> Request ambulance pickup</b>
                <small>A volunteer with an ambulance accepts the request and drives the patient to the hospital.</small>
              </span>
            </label>
          </div>

          <div className="cc-field full">
            <span className="cc-field-label" id="cc-urgency-label">Urgency level</span>
            <div className="cc-urgency-group" role="radiogroup" aria-labelledby="cc-urgency-label">
              <span className="cc-seg">
                <input type="radio" id="cc-urg-normal" name="urgency" checked={urgency === 'Normal'} onChange={() => setUrgency('Normal')} />
                <label htmlFor="cc-urg-normal" className="normal">Normal<small>Within 24–48 hrs</small></label>
              </span>
              <span className="cc-seg">
                <input type="radio" id="cc-urg-critical" name="urgency" checked={urgency === 'CRITICAL'} onChange={() => setUrgency('CRITICAL')} />
                <label htmlFor="cc-urg-critical" className="critical"><Flame size={12} aria-hidden="true" />Critical<small>Needed immediately</small></label>
              </span>
            </div>
          </div>

          <div className="cc-field full">
            <label htmlFor="cc-hospital-name">Hospital name</label>
            <input
              id="cc-hospital-name"
              type="text"
              value={hospitalName}
              onChange={(e) => { setHospitalName(e.target.value); setError(''); }}
              placeholder="e.g. Ruby Hall Clinic"
              required
            />
            <p className="cc-field-hint"><Building2 size={11} aria-hidden="true" /> Responders take the patient to this hospital.</p>
          </div>

          <div className="cc-field full">
            <label htmlFor="cc-hospital">Hospital location</label>
            <input
              id="cc-hospital"
              type="text"
              value={hospital}
              onChange={(e) => { setHospital(e.target.value); setError(''); }}
              placeholder="e.g. Ruby Hall Clinic, Shivaji Nagar"
              aria-describedby="cc-map-hint"
            />
            <div className="cc-map-actions" id="cc-map-hint">
              <button type="button" className="cc-map-btn" onClick={captureLocation} disabled={locating}>
                <LocateFixed size={13} aria-hidden="true" /> {locating ? 'Locating…' : 'Use my current location'}
              </button>
              <a
                className="cc-map-btn ghost"
                href={mapsOpenUrl(coords ? { lat: coords.lat, lng: coords.lng } : { query: hospital || 'hospital near me' })}
                target="_blank"
                rel="noreferrer"
              >
                <MapIcon size={13} aria-hidden="true" /> Open in Google Maps <ExternalLink size={11} aria-hidden="true" />
              </a>
              {coords && (
                  <button type="button" className="cc-map-clear" onClick={() => { resetGps(); setPreviewQuery(''); }}>
                    <X size={12} aria-hidden="true" /> Clear GPS
                  </button>
              )}
            </div>
            {locError && <p className="cc-map-error" role="alert">{locError}</p>}
            {(coords || previewQuery.length >= 3) && (
              <figure className="cc-map-preview">
                <iframe
                  key={coords ? 'gps' : previewQuery}
                  title={coords ? 'Captured location on Google Maps' : `Google Maps preview of ${previewQuery}`}
                  src={mapsEmbedSrc(coords ? { lat: coords.lat, lng: coords.lng } : { query: previewQuery })}
                  width="100%"
                  height="168"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <figcaption>
                  {coords ? (
                    <><b>Precise GPS location attached</b> — {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}.{' '}
                      <a href={mapsOpenUrl({ lat: coords.lat, lng: coords.lng })} target="_blank" rel="noreferrer">Open in Google Maps</a></>
                  ) : (
                    <>Map preview for “<b>{previewQuery}</b>” — check the pin before submitting.{' '}
                      <a href={mapsOpenUrl({ query: previewQuery })} target="_blank" rel="noreferrer">Open in Google Maps</a></>
                  )}
                </figcaption>
              </figure>
            )}
          </div>

          <div className="cc-field full">
            <label htmlFor="cc-message">Anything donors should know <span style={{ textTransform: 'none', color: '#a4b6af', fontWeight: 600 }}>(optional)</span></label>
            <textarea
              id="cc-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Surgery scheduled tonight, need A+ on standby…"
              maxLength={220}
            />
          </div>
        </div>

        {error && <p className="cc-success" role="alert" style={{ background: '#fdeae7', borderColor: '#f5c6bc', color: '#cf4b38' }}>{error}</p>}

        <button type="submit" className="cc-submit">
          <Droplets size={17} aria-hidden="true" /> Submit Emergency Request
        </button>

        {successAt && (
          <div className="cc-success" role="status" aria-live="polite">
            <Check size={16} aria-hidden="true" style={{ flex: '0 0 auto', marginTop: 1 }} />
            <span>Request logged as <b>Submitted</b>. Volunteers nearby can now see it on the Peer Donor Feed — watch the stepper below.</span>
          </div>
        )}
      </form>

      {/* ---------- Patient's active requests with live stepper ---------- */}
      <div className="cc-card cc-list-card" aria-label="My blood requests">
        <div className="cc-list-head">
          <div>
            <div className="cc-card-kicker teal"><History size={10} style={{ verticalAlign: '-1px' }} /> TRACK PROGRESS</div>
            <h3>My blood requests</h3>
            <p>Status updates live when a volunteer acts.</p>
          </div>
          <span className="cc-count-chip">{mine.length} active</span>
        </div>

        {mine.length === 0 ? (
          <div className="cc-empty">
            <div className="cc-empty-icon"><Droplets size={24} /></div>
            <b>No blood requests yet</b>
            <p>Submit your first emergency request and track it here from Submitted to Delivered / Fulfilled.</p>
          </div>
        ) : (
          <div className="cc-req-list">
            {mine.map((r) => {
              const final = r.status === 'Delivered / Fulfilled';
              return (
                <article className="cc-req" key={r.id} aria-label={`Blood request ${r.bloodGroup}, status ${r.status}`}>
                  <div className="cc-req-top">
                    <span className={`cc-blood-dot${r.urgency === 'CRITICAL' ? ' critical' : ''}`}>{r.bloodGroup}</span>
                    <div className="cc-req-info">
                      <b>{r.units} unit{r.units === 1 ? '' : 's'} of {r.bloodGroup}</b>
                      <small>
                        <span><MapPin size={11} aria-hidden="true" />{r.hospital}</span>
                        {typeof r.lat === 'number' && typeof r.lng === 'number' && (
                          <a className="cc-map-inline" href={mapsOpenUrl({ lat: r.lat, lng: r.lng })} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                            <ExternalLink size={10} aria-hidden="true" />Google Maps
                          </a>
                        )}
                        <span>{timeAgo(r.createdAt)}</span>
                      </small>
                    </div>
                    <span className={`cc-urgency ${r.urgency === 'CRITICAL' ? 'critical' : 'normal'}`}>
                      {r.urgency === 'CRITICAL' && <Flame size={11} aria-hidden="true" />}
                      {r.urgency}
                    </span>
                  </div>

                  {r.ambulanceRequest && (
                    <div className={`cc-live-row${r.acceptedBy ? ' accepted' : ''}`}>
                      <span className="cc-live-status">
                        <Ambulance size={13} aria-hidden="true" />
                        {r.acceptedBy
                          ? <><b>{r.acceptedBy}</b> is on the way to {r.hospitalName || r.hospital}</>
                          : 'Waiting for a volunteer with an ambulance to accept'}
                      </span>
                      {r.acceptedBy && r.liveSharing && (
                        <button
                          type="button"
                          className="cc-live-btn"
                          onClick={() => (liveLocation.watching ? stopLiveLocation(r.id) : shareLiveLocation(r.id))}
                        >
                          <Radio size={12} aria-hidden="true" />
                          {liveLocation.watching ? 'Stop sharing live location' : 'Share live location'}
                        </button>
                      )}
                      {r.liveSharing && (
                        <small className="cc-live-hint">
                          Live location active{r.liveUpdatedAt ? ` · updated ${timeAgo(r.liveUpdatedAt)}` : ''}
                        </small>
                      )}
                    </div>
                  )}

                  {r.message && <p className="cc-req-msg"><MessageCircle size={11} aria-hidden="true" style={{ verticalAlign: '-1px', marginRight: 5 }} />{r.message}</p>}

                  <div className="cc-req-status-line">
                    <small>4-stage progress</small>
                    <span className={`cc-stage-pill${final ? ' final' : ''}`}>{r.status}</span>
                  </div>
                  <StatusStepper status={r.status} />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
