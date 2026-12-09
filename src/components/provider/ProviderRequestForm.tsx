import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock3,
  ExternalLink,
  History,
  LocateFixed,
  MapPin,
  Map as MapIcon,
  MessageCircle,
  ShieldCheck,
  X,
  Camera,
  ImagePlus,
  FileCheck2,
} from 'lucide-react';
import ProviderStatusStepper from './ProviderStatusStepper';
import {
  isProviderRequestType,
  normalizeProviderStatus,
  providerTypeMeta,
  type DoctorOption,
  type ProviderRequest,
  type ProviderSubmission,
} from './types';
import { useGpsCapture } from '../assistance/geo';
import { mapsEmbedSrc, mapsOpenUrl } from '../assistance/store';
import { formatWhen } from '../../types/careconnect';
import '../assistance/assistance.css';
import './provider-requests.css';

/**
 * Patient-side Provider request form + live tracking list.
 * Mirrors the latest blood module: same cc-card design, GPS auto-fill,
 * Google Maps preview, and a shared 4-stage status stepper.
 */
export default function ProviderRequestForm({
  requestType,
  requests,
  doctors,
  onSubmit,
}: {
  requestType: string;
  requests: ProviderRequest[];
  doctors: DoctorOption[];
  onSubmit: (submission: ProviderSubmission) => void;
}) {
  const [medicine, setMedicine] = useState('');
  const [doctor, setDoctor] = useState('');
  const [location, setLocation] = useState('');
  const [message, setMessage] = useState('');
  const [successAt, setSuccessAt] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [previewQuery, setPreviewQuery] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [receiptType, setReceiptType] = useState('');
  const [receiptData, setReceiptData] = useState('');
  const [receiptError, setReceiptError] = useState('');
  const { coords, locating, error: locError, capture, reset: resetGps } =
    useGpsCapture();

  const isPickup = /medicine|prescription|pickup|pill|pharmacy/i.test(requestType);
  const meta = providerTypeMeta(requestType);
  const Icon = meta.Icon;

  const mine = useMemo(
    () =>
      requests
        .filter(
          (request) =>
            request.destination === 'Provider' &&
            isProviderRequestType(request.type) &&
            (!request.patientName || request.patientName === 'Alex Morgan'),
        )
        .sort(
          (a, b) =>
            (Date.parse(b.createdAt || '') || 0) -
            (Date.parse(a.createdAt || '') || 0),
        ),
    [requests],
  );

  useEffect(() => {
    if (coords) return;
    const timer = window.setTimeout(
      () => setPreviewQuery(location.trim()),
      700,
    );
    return () => window.clearTimeout(timer);
  }, [location, coords]);

  useEffect(() => {
    if (!successAt) return;
    const timer = window.setTimeout(() => setSuccessAt(null), 6000);
    return () => window.clearTimeout(timer);
  }, [successAt]);

  const captureLocation = () =>
    capture((address) => {
      setLocation(address);
      setError('');
    });

  const clearGps = () => {
    resetGps();
    setPreviewQuery('');
  };

  /** Read an optional prescription / receipt photo into a data URL (demo storage). */
  const handleReceipt = (file: File | null) => {
    setReceiptError('');
    if (!file) {
      setReceiptName('');
      setReceiptType('');
      setReceiptData('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setReceiptError('Attach an image file (JPG or PNG).');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setReceiptError('Image is too large — keep it under 2.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setReceiptData(typeof reader.result === 'string' ? reader.result : '');
      setReceiptName(file.name);
      setReceiptType(file.type);
    };
    reader.onerror = () => setReceiptError('Could not read that image — try another file.');
    reader.readAsDataURL(file);
  };

  const clearReceipt = () => {
    setReceiptName('');
    setReceiptType('');
    setReceiptData('');
    setReceiptError('');
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    let details = 'Health support';
    if (requestType === 'Prescription medicine pickup') {
      if (medicine.trim().length < 2 || doctor.trim().length < 2) {
        setError('Please enter the medicine and select a doctor.');
        return;
      }
      details = `${medicine.trim()} · ${doctor.trim()}`;
    }

    const finalLocation =
      location.trim() ||
      (coords
        ? `GPS location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
        : '');
    if (finalLocation.length < 3) {
      setError('Add the location — or tap “Use my current location”.');
      return;
    }

    onSubmit({
      type: requestType,
      details,
      location: finalLocation,
      message: message.trim(),
      lat: coords?.lat,
      lng: coords?.lng,
      attachmentName: receiptData ? receiptName : undefined,
      attachmentType: receiptData ? receiptType : undefined,
      attachmentData: receiptData || undefined,
    });

    setMedicine('');
    setDoctor('');
    setLocation('');
    setMessage('');
    setError('');
    setSuccessAt(Date.now());
    clearReceipt();
    resetGps();
    setPreviewQuery('');
  };

  return (
    <div className="cc-patient-grid">
      <form
        className="cc-card cc-form-card"
        onSubmit={submit}
        aria-label={`${requestType} form`}
      >
        <div className="cc-form-head">
          <span className={`cc-form-icon provider ${meta.className}`}>
            <Icon size={22} />
          </span>
          <div>
            <div className="cc-card-kicker teal">PROVIDER ASSISTANCE</div>
            <h3>{requestType}</h3>
          </div>
        </div>
        <p className="cc-form-sub">
          Submitted instantly and routed to the Provider request desk. Track
          every stage below.
        </p>

        <div className="cc-form-grid">
          {requestType === 'Prescription medicine pickup' && (
            <>
              <div className="cc-field full">
                <label htmlFor="cp-medicine">Medicine name</label>
                <input
                  id="cp-medicine"
                  value={medicine}
                  onChange={(event) => {
                    setMedicine(event.target.value);
                    setError('');
                  }}
                  placeholder="e.g. Paracetamol 500mg"
                  required
                />
              </div>
              <div className="cc-field full">
                <label htmlFor="cp-doctor">Doctor &amp; specialty</label>
                <select
                  id="cp-doctor"
                  value={doctor}
                  onChange={(event) => {
                    setDoctor(event.target.value);
                    setError('');
                  }}
                  required
                >
                  <option value="" disabled>
                    Select a doctor and specialty
                  </option>
                  {doctors.map((option) => (
                    <option
                      key={option.name}
                      value={`${option.name} · ${option.specialty}`}
                    >
                      {option.name} — {option.specialty}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="cc-field full">
            <label htmlFor="cp-location">Location</label>
            <input
              id="cp-location"
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                setError('');
              }}
              placeholder="Enter an address — or auto-fill with GPS"
              aria-describedby="cp-map-hint"
              required={!coords}
            />
            <div className="cc-map-actions" id="cp-map-hint">
              <button
                type="button"
                className="cc-map-btn"
                onClick={captureLocation}
                disabled={locating}
              >
                <LocateFixed size={13} aria-hidden="true" />
                {locating ? 'Locating…' : 'Use my current location'}
              </button>
              <a
                className="cc-map-btn ghost"
                href={mapsOpenUrl(
                  coords
                    ? { lat: coords.lat, lng: coords.lng }
                    : { query: location || 'hospital near me' },
                )}
                target="_blank"
                rel="noreferrer"
              >
                <MapIcon size={13} aria-hidden="true" /> Open in Google Maps
                <ExternalLink size={11} aria-hidden="true" />
              </a>
              {coords && (
                <button
                  type="button"
                  className="cc-map-clear"
                  onClick={clearGps}
                >
                  <X size={12} aria-hidden="true" /> Clear GPS
                </button>
              )}
            </div>
            {locError && (
              <p className="cc-map-error" role="alert">
                {locError}
              </p>
            )}
            {(coords || previewQuery.length >= 3) && (
              <figure className="cc-map-preview">
                <iframe
                  key={coords ? 'gps' : previewQuery}
                  title={
                    coords
                      ? 'Captured location on Google Maps'
                      : `Google Maps preview of ${previewQuery}`
                  }
                  src={mapsEmbedSrc(
                    coords
                      ? { lat: coords.lat, lng: coords.lng }
                      : { query: previewQuery },
                  )}
                  width="100%"
                  height="168"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                <figcaption>
                  {coords ? (
                    <>
                      <b>GPS location attached</b> — {coords.lat.toFixed(5)},{' '}
                      {coords.lng.toFixed(5)}.{' '}
                      <a
                        href={mapsOpenUrl({
                          lat: coords.lat,
                          lng: coords.lng,
                        })}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open in Google Maps
                      </a>
                    </>
                  ) : (
                    <>
                      Map preview for “<b>{previewQuery}</b>” — check the pin
                      before submitting.{' '}
                      <a
                        href={mapsOpenUrl({ query: previewQuery })}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open in Google Maps
                      </a>
                    </>
                  )}
                </figcaption>
              </figure>
            )}
          </div>

          <div className="cc-field full">
            <label htmlFor="cp-message">
              Message{' '}
              <span
                style={{
                  textTransform: 'none',
                  color: '#a4b6af',
                  fontWeight: 600,
                }}
              >
                (optional)
              </span>
            </label>
            <textarea
              id="cp-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Add any details that might help the provider…"
              maxLength={240}
            />
          </div>

          {isPickup && (
            <div className="cc-field full">
              <span className="cc-field-label">
                Prescription / receipt photo <span className="cc-optional">(optional)</span>
              </span>
              <p className="cc-field-hint">
                <Camera size={11} aria-hidden="true" /> Attach a photo of the doctor's prescription or receipt so the
                volunteer can collect the right medicines.
              </p>
              {receiptData ? (
                <div className="cc-receipt-preview">
                  <img src={receiptData} alt={receiptName || 'Attached prescription or receipt'} />
                  <div className="cc-receipt-meta">
                    <b><FileCheck2 size={12} aria-hidden="true" /> {receiptName || 'Attached image'}</b>
                    <small>Attached to this pickup request</small>
                    <button type="button" className="cc-receipt-remove" onClick={clearReceipt}>
                      <X size={12} aria-hidden="true" /> Remove photo
                    </button>
                  </div>
                </div>
              ) : (
                <label className="cc-upload" htmlFor="cp-receipt">
                  <ImagePlus size={18} aria-hidden="true" />
                  <span><b>Upload prescription or receipt</b><small>JPG or PNG · up to 2.5 MB</small></span>
                  <input
                    id="cp-receipt"
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(event) => handleReceipt(event.target.files?.[0] ?? null)}
                  />
                </label>
              )}
              {receiptError && <p className="cc-map-error" role="alert">{receiptError}</p>}
            </div>
          )}
        </div>

        {error && (
          <p
            className="cc-success"
            role="alert"
            style={{
              background: '#fdeae7',
              borderColor: '#f5c6bc',
              color: '#cf4b38',
            }}
          >
            {error}
          </p>
        )}

        <button type="submit" className="cc-submit provider">
          <Icon size={17} aria-hidden="true" /> Submit Provider Request
        </button>

        {successAt && (
          <div className="cc-success" role="status" aria-live="polite">
            <Check size={16} aria-hidden="true" />
            <span>
              Request logged as <b>Submitted</b>. It is now on the Provider
              request desk — track the stages below.
            </span>
          </div>
        )}
      </form>

      <div className="cc-card cc-list-card" aria-label="My provider requests">
        <div className="cc-list-head">
          <div>
            <div className="cc-card-kicker teal">
              <History
                size={10}
                style={{ verticalAlign: '-1px' }}
              />{' '}
              TRACK PROGRESS
            </div>
            <h3>My provider requests</h3>
            <p>Status updates live when a provider acts.</p>
          </div>
          <span className="cc-count-chip">{mine.length} active</span>
        </div>

        {mine.length === 0 ? (
          <div className="cc-empty">
            <div className="cc-empty-icon">
              <ShieldCheck size={24} />
            </div>
            <b>No provider requests yet</b>
            <p>Submit this form and track it here from Submitted to Completed.</p>
          </div>
        ) : (
          <div className="cc-req-list">
            {mine.map((request) => {
              const requestMeta = providerTypeMeta(request.type);
              const RequestIcon = requestMeta.Icon;
              const stage = normalizeProviderStatus(request.status);
              const final = stage === 'Completed';
              return (
                <article
                  className="cc-req"
                  key={request.id}
                  aria-label={`${request.type}, status ${stage}`}
                >
                  <div className="cc-req-top">
                    <span className={`cc-task-icon ${requestMeta.className}`}>
                      <RequestIcon size={19} />
                    </span>
                    <div className="cc-req-info">
                      <b>{request.type}</b>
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
                              href={mapsOpenUrl({
                                lat: request.lat,
                                lng: request.lng,
                              })}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <ExternalLink size={10} aria-hidden="true" />
                              Map
                            </a>
                          )}
                      </small>
                    </div>
                    <span className={`cc-stage-pill${final ? ' final' : ''}`}>
                      {stage}
                    </span>
                  </div>

                  <p className="cc-req-msg">{request.details}</p>
                  {request.message && (
                    <p className="cc-req-msg">
                      <MessageCircle
                        size={11}
                        aria-hidden="true"
                        style={{ verticalAlign: '-1px', marginRight: 5 }}
                      />
                      {request.message}
                    </p>
                  )}

                  <div className="cc-req-status-line">
                    <small>4-stage progress</small>
                  </div>
                  <ProviderStatusStepper status={request.status} />
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
