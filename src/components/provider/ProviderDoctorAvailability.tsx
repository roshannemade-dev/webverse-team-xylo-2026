import { useMemo } from 'react';
import { CalendarX2, CheckCircle2, Stethoscope, TriangleAlert } from 'lucide-react';
import {
  DOCTOR_DIRECTORY,
  activeAppointmentsForDoctor,
  isDoctorAvailable,
  type AppointmentItem,
} from '../../types/careconnect';
import { toggleDoctorAvailability, useCareConnectState } from '../../state/careconnectStore';
import './provider.css';

export type ProviderDoctorAvailabilityProps = {
  onNotify?: (message: string) => void;
};

/**
 * Phase 2 — Provider-initiated doctor unavailability.
 * A single-action toggle per doctor flips `isAvailable`. Marking a doctor
 * unavailable automatically disrupts their active (Pending/Confirmed)
 * bookings; the Patient workspace shows a red alert + reschedule action.
 */
export default function ProviderDoctorAvailability({ onNotify }: ProviderDoctorAvailabilityProps) {
  const { appointments, doctorAvailability } = useCareConnectState();

  const rows = useMemo(
    () =>
      DOCTOR_DIRECTORY.map((doctor) => ({
        doctor,
        available: isDoctorAvailable(doctorAvailability, doctor.name),
        activeCount: activeAppointmentsForDoctor(appointments, doctor.name).length,
      })),
    [appointments, doctorAvailability],
  );

  const unavailableCount = rows.filter((row) => !row.available).length;

  const handleToggle = (doctorName: string) => {
    const { available, disruptedCount } = toggleDoctorAvailability(doctorName);
    if (available) {
      onNotify?.(`${doctorName} is marked available again. New bookings can be made.`);
    } else {
      onNotify?.(
        disruptedCount > 0
          ? `${doctorName} marked unavailable — ${disruptedCount} active appointment${disruptedCount === 1 ? '' : 's'} disrupted. The Patient workspace now shows a reschedule alert.`
          : `${doctorName} marked unavailable. No active appointments were affected.`,
      );
    }
  };

  return (
    <section className="provider-availability" aria-labelledby="provider-availability-title">
      <div className="provider-availability-heading">
        <div>
          <div className="provider-kicker">PHASE 2 · DOCTOR AVAILABILITY</div>
          <h2 id="provider-availability-title">Doctor availability</h2>
          <p>
            Mark any doctor unavailable and their active bookings are disrupted automatically.
            Affected patients see an urgent alert and can reschedule from their dashboard.
          </p>
        </div>
        <span className={`provider-availability-count ${unavailableCount > 0 ? 'alert' : ''}`} aria-live="polite">
          {unavailableCount > 0 ? (
            <>
              <TriangleAlert size={13} aria-hidden="true" /> {unavailableCount} unavailable
            </>
          ) : (
            <>
              <CheckCircle2 size={13} aria-hidden="true" /> All doctors available
            </>
          )}
        </span>
      </div>

      <div className="provider-doctor-list">
        {rows.map(({ doctor, available, activeCount }) => (
          <article className={`provider-doctor-row ${available ? '' : 'unavailable'}`} key={doctor.id}>
            <div className="provider-doctor-avatar" style={{ background: doctor.color }} aria-hidden="true">
              <img src={doctor.image} alt="" />
            </div>
            <div className="provider-doctor-info">
              <b>{doctor.name}</b>
              <small>
                {doctor.specialty} · {doctor.hospital}
              </small>
              <span className={`provider-doctor-status ${available ? 'available' : 'unavailable'}`}>
                {available ? <CheckCircle2 size={12} aria-hidden="true" /> : <CalendarX2 size={12} aria-hidden="true" />}
                {available ? 'Available' : 'Unavailable'}
              </span>
              {!available && activeCount > 0 && (
                <small className="provider-doctor-disrupted">
                  {activeCount} appointment{activeCount === 1 ? '' : 's'} disrupted — awaiting patient reschedule
                </small>
              )}
            </div>
            <button
              type="button"
              className={`provider-availability-toggle ${available ? 'mark-unavailable' : 'mark-available'}`}
              aria-pressed={!available}
              aria-label={`${available ? 'Mark' : 'Mark'} ${doctor.name} ${available ? 'unavailable' : 'available'}`}
              onClick={() => handleToggle(doctor.name)}
            >
              <Stethoscope size={14} aria-hidden="true" />
              {available ? 'Mark Unavailable' : 'Mark Available'}
            </button>
          </article>
        ))}
      </div>

      <p className="provider-availability-note">
        <TriangleAlert size={13} aria-hidden="true" />
        Marking a doctor unavailable disrupts their Pending and Confirmed bookings. Disrupted patients
        must pick a new doctor or slot — the old booking is replaced, never duplicated.
      </p>
    </section>
  );
}
