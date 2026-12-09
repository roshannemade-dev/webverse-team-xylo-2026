import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Clock3, TriangleAlert, X } from 'lucide-react';
import {
  DOCTOR_DIRECTORY,
  isDoctorAvailable,
  type AppointmentItem,
  type DoctorAvailability,
} from '../../types/careconnect';
import { providerRescheduleAppointment } from '../../state/careconnectStore';
import './provider.css';

const QUICK_TIMES = ['09:00', '10:30', '12:00', '14:00', '16:30', '18:00'];

/** `2026-12-09` → `December 9, 2026` */
export function toDisplayDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00`);
  if (!value || Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' });
}

/** `14:00` → `02:00 PM` */
export function toDisplayTime(value: string): string {
  if (!value) return '';
  const [hoursRaw, minutes = '00'] = value.split(':');
  const hours = Number(hoursRaw);
  if (Number.isNaN(hours)) return value;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const normalised = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(normalised).padStart(2, '0')}:${minutes} ${suffix}`;
}

/** Best-effort parsing of the existing stored date/time strings back into input values. */
function initialDate(appointment: AppointmentItem): string {
  const parsed = new Date(appointment.date);
  if (!Number.isNaN(parsed.getTime())) {
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${parsed.getFullYear()}-${month}-${day}`;
  }
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function initialTime(appointment: AppointmentItem): string {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(appointment.time || '');
  if (!match) return '10:30';
  let hours = Number(match[1]);
  const minutes = match[2];
  const suffix = match[3]?.toUpperCase();
  if (suffix === 'PM' && hours !== 12) hours += 12;
  if (suffix === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
}

export type ProviderRescheduleModalProps = {
  appointment: AppointmentItem;
  doctorAvailability: DoctorAvailability;
  onClose: () => void;
  onDone: (message: string) => void;
};

/**
 * Provider-side reschedule. Works for any appointment, at any time, and lets the
 * provider type an exact time (plus quick slots) instead of only picking a
 * predefined booking slot.
 */
export default function ProviderRescheduleModal({
  appointment,
  doctorAvailability,
  onClose,
  onDone,
}: ProviderRescheduleModalProps) {
  const [doctorName, setDoctorName] = useState(appointment.doctor);
  const [date, setDate] = useState(() => initialDate(appointment));
  const [time, setTime] = useState(() => initialTime(appointment));

  const selectedDoctor = useMemo(
    () => DOCTOR_DIRECTORY.find((doctor) => doctor.name === doctorName) ?? DOCTOR_DIRECTORY[0],
    [doctorName],
  );
  const selectedAvailable = isDoctorAvailable(doctorAvailability, selectedDoctor.name);
  const canSave = Boolean(doctorName && date && time && selectedAvailable);

  const save = () => {
    if (!canSave) return;
    const displayDate = toDisplayDate(date);
    const displayTime = toDisplayTime(time);
    const ok = providerRescheduleAppointment(appointment.id, {
      doctor: selectedDoctor.name,
      specialty: selectedDoctor.specialty,
      hospital: selectedDoctor.hospital,
      address: selectedDoctor.address,
      date: displayDate,
      time: displayTime,
    });
    if (ok) {
      onDone(
        `${appointment.patientName || 'Alex Morgan'}'s appointment moved to ${selectedDoctor.name} · ${displayDate} · ${displayTime}. The patient sees it as Confirmed.`,
      );
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="modal provider-reschedule-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="provider-reschedule-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <div className="section-kicker">PROVIDER · RESCHEDULE ANY TIME</div>
            <h2 id="provider-reschedule-title">Reschedule appointment</h2>
            <p>Move this booking to another doctor, date, or a time you type in yourself.</p>
          </div>
          <button className="close" onClick={onClose} aria-label="Close reschedule dialog" type="button">
            <X size={20} />
          </button>
        </div>

        <div className="provider-reschedule-current">
          <span><b>Patient</b>{appointment.patientName || 'Alex Morgan'}</span>
          <span><b>Doctor</b>{appointment.doctor}</span>
          <span><b>Current slot</b>{appointment.date} · {appointment.time}</span>
        </div>

        <label className="provider-field" htmlFor="reschedule-doctor">
          <span>Doctor</span>
          <select
            id="reschedule-doctor"
            value={doctorName}
            onChange={(event) => setDoctorName(event.target.value)}
          >
            {DOCTOR_DIRECTORY.map((doctor) => (
              <option key={doctor.id} value={doctor.name} disabled={!isDoctorAvailable(doctorAvailability, doctor.name)}>
                {doctor.name} · {doctor.specialty}
                {isDoctorAvailable(doctorAvailability, doctor.name) ? '' : ' (unavailable)'}
              </option>
            ))}
          </select>
        </label>

        {!selectedAvailable && (
          <p className="provider-reschedule-warning">
            <TriangleAlert size={14} aria-hidden="true" /> {selectedDoctor.name} is currently unavailable. Pick an
            available doctor or mark this doctor available first.
          </p>
        )}

        <div className="provider-reschedule-grid">
          <label className="provider-field" htmlFor="reschedule-date">
            <span><CalendarDays size={13} aria-hidden="true" /> New date</span>
            <input
              id="reschedule-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label className="provider-field" htmlFor="reschedule-time">
            <span><Clock3 size={13} aria-hidden="true" /> New time</span>
            <input
              id="reschedule-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </label>
        </div>

        <div className="provider-quick-times" role="group" aria-label="Quick time slots">
          {QUICK_TIMES.map((slot) => (
            <button
              type="button"
              key={slot}
              className={time === slot ? 'selected' : ''}
              aria-pressed={time === slot}
              onClick={() => setTime(slot)}
            >
              {toDisplayTime(slot)}
            </button>
          ))}
        </div>

        <p className="provider-reschedule-preview">
          New booking: <b>{selectedDoctor.name}</b> · {toDisplayDate(date)} · {toDisplayTime(time)}
          <small>The appointment becomes Confirmed with a reference ID. The patient keeps a note of the original slot.</small>
        </p>

        <button type="button" className="confirm" disabled={!canSave} onClick={save}>
          Confirm new appointment <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
