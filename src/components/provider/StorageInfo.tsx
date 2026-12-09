import { Database, HardDrive, Info, ShieldCheck } from 'lucide-react';
import { useCareConnectState } from '../../state/careconnectStore';
import { useAssistance } from '../assistance/store';
import './provider.css';

/** Browsers cap localStorage at roughly 5 MB; used for the "storage used" readout. */
const STORAGE_BUDGET = 5 * 1024 * 1024;

function bytesFor(key: string): number {
  try {
    return (localStorage.getItem(key) || '').length;
  } catch {
    return 0;
  }
}

function prettyBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Transparent data-storage summary. Every request lives in this browser's
 * localStorage — there is no server — so this panel shows exactly which keys
 * hold what and how much space they take.
 */
export default function StorageInfo() {
  const { requests, appointments } = useCareConnectState();
  const { blood, help } = useAssistance();

  const keys = [
    {
      key: 'careconnect-appointments',
      label: 'Appointments & reschedules',
      count: appointments.length,
      note: 'Shared by Patient and Provider',
    },
    {
      key: 'careconnect-requests',
      label: 'Medicine pickups & health emergencies',
      count: requests.length,
      note: 'Shared by Patient, Volunteers and Provider desk',
    },
    {
      key: 'careconnect-blood-requests',
      label: 'Blood / ambulance requests',
      count: blood.length,
      note: 'Patient tracker, volunteer feed, command bar',
    },
    {
      key: 'careconnect-help-tasks',
      label: 'Help Board tasks',
      count: help.length,
      note: 'Patient posts, volunteers complete',
    },
    {
      key: 'careconnect-doctor-availability',
      label: 'Doctor availability flags',
      count: null,
      note: 'Provider toggles, drives the disruption alert',
    },
  ];

  const used = keys.reduce((total, item) => total + bytesFor(item.key), 0);
  const percent = Math.min(100, Math.round((used / STORAGE_BUDGET) * 100));

  return (
    <section className="storage-info" aria-labelledby="storage-info-title">
      <div className="storage-info-head">
        <span className="storage-info-icon"><Database size={18} aria-hidden="true" /></span>
        <div>
          <div className="provider-kicker">WHERE YOUR REQUEST IS SAVED</div>
          <h2 id="storage-info-title">This browser&rsquo;s local storage</h2>
          <p>
            Every request, appointment and uploaded photo is stored in this browser only — no
            server, no account. Clearing browser data or using another device means starting fresh.
          </p>
        </div>
      </div>

      <ul className="storage-key-list">
        {keys.map((item) => (
          <li key={item.key}>
            <code>{item.key}</code>
            <span>
              <b>{item.label}</b>
              <small>{item.note}</small>
            </span>
            <span className="storage-key-meta">
              {item.count !== null && <em>{item.count} record{item.count === 1 ? '' : 's'}</em>}
              <small>{prettyBytes(bytesFor(item.key))}</small>
            </span>
          </li>
        ))}
      </ul>

      <div className="storage-meter">
        <div className="storage-meter-label">
          <span><HardDrive size={13} aria-hidden="true" /> Used {prettyBytes(used)} of ~5 MB</span>
          <b>{percent}%</b>
        </div>
        <div className="storage-meter-bar"><span style={{ width: `${Math.max(2, percent)}%` }} /></div>
      </div>

      <p className="storage-info-note">
        <ShieldCheck size={13} aria-hidden="true" />
        Photos are stored as base64 inside the request record, so a large image uses several megabytes.
        Remove old entries from the Volunteer dashboard to free space.
      </p>
      <p className="storage-info-note">
        <Info size={13} aria-hidden="true" />
        To inspect raw data: DevTools → Application → Local Storage → this site.
      </p>
    </section>
  );
}
