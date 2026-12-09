import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  CalendarClock,
  RotateCcw,
  Search,
  Stethoscope,
  TriangleAlert,
  UserRound,
  X,
} from 'lucide-react';
import {
  APPOINTMENT_STATUS,
  DEFAULT_REJECTION_REASON,
  appointmentDay,
  appointmentPlace,
  initialsFor,
  normalizeAppointmentStatus,
  statusLabel,
  statusTone,
  type AppointmentItem,
  type Role,
} from '../../types/careconnect';

/** This contract lets Pervez's ProviderAppointments component replace this fallback queue. */
export type ProviderAppointmentQueueProps = {
  appointments: AppointmentItem[];
  onConfirm: (appointment: AppointmentItem) => void;
  /** `reason` is the doctor's reason, shown to the patient in "My requests". */
  onReject: (appointment: AppointmentItem, reason?: string) => void;
  onReopen?: (appointment: AppointmentItem) => void;
  onSwitchRole?: (role: Role) => void;
  onLoadSample?: () => void;
  /** Opens the provider reschedule dialog (any appointment, any status, manual time). */
  onReschedule?: (appointment: AppointmentItem) => void;
};

const REJECTION_REASONS = [
  'Doctor is unavailable at this time. Please pick another slot.',
  'The clinic is fully booked for this day.',
  'This service is not available at the selected hospital.',
] as const;

const statusFilters = ['All', 'Pending', 'Confirmed', 'Disrupted', 'Rejected'] as const;

export default function ProviderAppointmentRequests({
  appointments,
  onConfirm,
  onReject,
  onReopen,
  onSwitchRole,
  onLoadSample,
  onReschedule,
}: ProviderAppointmentQueueProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return appointments.filter((appointment) => {
      const status = normalizeAppointmentStatus(appointment.status);
      const matchesStatus = statusFilter === 'All' || status.toLowerCase() === statusFilter.toLowerCase();
      const text = `${appointment.doctor} ${appointment.specialty} ${appointment.date} ${appointment.time} ${appointment.referenceId || ''}`;
      return matchesStatus && (!search || text.toLowerCase().includes(search));
    });
  }, [appointments, query, statusFilter]);

  return (
    <section className="provider-queue" aria-labelledby="provider-appointment-title">
      <div className="provider-queue-heading">
        <div>
          <div className="provider-kicker">PATIENT SCHEDULE</div>
          <h2 id="provider-appointment-title">Appointment requests</h2>
          <p>Review booking requests sent by patients. Status changes are immediately visible in the Patient workspace.</p>
        </div>
        <span className="provider-queue-count" aria-live="polite">{filtered.length} shown</span>
      </div>

      <div className="provider-info-banner">
        <BadgeCheck size={17} aria-hidden="true" />
        <span>Confirming creates a demo reference ID such as <b>HC-1048</b>. Rejecting uses the shared <b>Rejected</b> status.</span>
      </div>

      <div className="provider-filters">
        <label className="provider-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search appointment requests</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search doctor, specialty, date, or reference ID..."
          />
        </label>
      </div>

      <div className="provider-status-filters" role="group" aria-label="Filter appointment requests by status">
        {statusFilters.map((status) => {
          const count = status === 'All'
            ? appointments.length
            : appointments.filter((appointment) => normalizeAppointmentStatus(appointment.status).toLowerCase() === status.toLowerCase()).length;
          return (
            <button
              key={status}
              type="button"
              className={statusFilter === status ? 'selected' : ''}
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
            >
              {status} <span>{count}</span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="provider-empty">
          <span className="provider-empty-icon"><CalendarDays size={25} /></span>
          <h3>{appointments.length ? 'No appointments match these filters' : 'No appointment requests yet'}</h3>
          <p>
            {appointments.length
              ? 'Try another status or search term.'
              : 'Switch to the Patient workspace, find a doctor, and submit an appointment request.'}
          </p>
          <div className="provider-empty-actions">
            {appointments.length > 0 && (
              <button type="button" className="provider-button ghost" onClick={() => { setQuery(''); setStatusFilter('All'); }}>
                Clear filters
              </button>
            )}
            {onLoadSample && <button type="button" className="provider-button" onClick={onLoadSample}>Load sample patient requests</button>}
            {onSwitchRole && (
              <button type="button" className="provider-button ghost" onClick={() => onSwitchRole('Patient')}>
                Open Patient workspace <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="provider-appointment-list">
          {filtered.map((appointment) => {
            const status = normalizeAppointmentStatus(appointment.status);
            const terminal = status === APPOINTMENT_STATUS.CONFIRMED || status === APPOINTMENT_STATUS.REJECTED;
            return (
              <article className="provider-appointment-card" key={appointment.id}>
                <div className="provider-appointment-top">
                  <span className="provider-doctor-avatar" aria-hidden="true">{initialsFor(appointment.doctor)}</span>
                  <div className="provider-appointment-title">
                    <h3>{appointment.doctor}</h3>
                    <p><Stethoscope size={13} /> {appointment.specialty}</p>
                    <p className="provider-patient-line">
                      <UserRound size={13} /> Patient: <b>{appointment.patientName || 'Alex Morgan'}</b>
                    </p>
                  </div>
                  <span className={`status-pill ${statusTone(status)}`}>{statusLabel(status)}</span>
                </div>

                <div className="provider-name-pair" aria-label="Doctor and patient">
                  <span><Stethoscope size={13} aria-hidden="true" /><small>Doctor</small><b>{appointment.doctor}</b></span>
                  <span><UserRound size={13} aria-hidden="true" /><small>Patient</small><b>{appointment.patientName || 'Alex Morgan'}</b></span>
                </div>

                {(() => {
                  const place = appointmentPlace(appointment);
                  const day = appointmentDay(appointment.date);
                  return (
                    <dl className="provider-appt-details">
                      <div><dt>Day</dt><dd>{day || '—'}</dd></div>
                      <div><dt>Date</dt><dd>{appointment.date}</dd></div>
                      <div><dt>Time</dt><dd>{appointment.time}</dd></div>
                      <div><dt>Patient</dt><dd>{appointment.patientName || 'Alex Morgan'}</dd></div>
                      <div><dt>Hospital</dt><dd>{place.hospital}</dd></div>
                      <div><dt>Address</dt><dd>{place.address}</dd></div>
                    </dl>
                  );
                })()}

                {appointment.rescheduleNote && (
                  <p className="provider-reschedule-note">
                    <CalendarClock size={14} aria-hidden="true" /> {appointment.rescheduleNote}
                  </p>
                )}

                {appointment.referenceId && (
                  <div className="provider-reference">
                    <BadgeCheck size={15} aria-hidden="true" /> Demo reference ID <b>{appointment.referenceId}</b>
                  </div>
                )}

                {status === APPOINTMENT_STATUS.REJECTED && appointment.rejectionReason && (
                  <p className="provider-rejection-reason">
                    <X size={14} aria-hidden="true" /> Reason sent to patient: “{appointment.rejectionReason}”
                  </p>
                )}

                {status === APPOINTMENT_STATUS.DISRUPTED && (
                  <div className="provider-disrupted-note">
                    <TriangleAlert size={15} aria-hidden="true" />
                    <span>
                      Doctor marked unavailable — this booking is disrupted. The patient has been alerted and can reschedule to another available doctor.
                    </span>
                  </div>
                )}

                {rejectingId === appointment.id ? (
                  <div className="provider-reject-form">
                    <b>Reject this appointment request</b>
                    <p>Add the doctor's reason below. The patient will see it under the doctor's name in “My requests”.</p>
                    <label className="provider-reason-label" htmlFor={`reject-reason-${appointment.id}`}>
                      Add reason manually
                    </label>
                    <textarea
                      id={`reject-reason-${appointment.id}`}
                      rows={3}
                      value={reasonDraft}
                      onChange={(event) => setReasonDraft(event.target.value)}
                      placeholder="Type the reason here — e.g. Doctor is on leave that day, please choose another date..."
                    />
                    <span className="provider-reason-quick-label">Or choose a quick reason:</span>
                    <div className="provider-reason-chips" role="group" aria-label="Quick rejection reasons">
                      {REJECTION_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          className={reasonDraft === reason ? 'selected' : ''}
                          aria-pressed={reasonDraft === reason}
                          onClick={() => setReasonDraft(reason)}
                        >
                          {reason}
                        </button>
                      ))}
                    </div>
                    <div className="provider-card-actions">
                      <button
                        type="button"
                        className="provider-send-rejection"
                        onClick={() => {
                          onReject(appointment, reasonDraft.trim() || DEFAULT_REJECTION_REASON);
                          setRejectingId(null);
                          setReasonDraft('');
                        }}
                      >
                        <X size={14} /> Send rejection to patient
                      </button>
                      <button type="button" className="ghost" onClick={() => { setRejectingId(null); setReasonDraft(''); }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="provider-card-actions" aria-label={`Actions for ${appointment.doctor} appointment`}>
                    {onReschedule && (
                      <button type="button" className="reschedule" onClick={() => onReschedule(appointment)}>
                        <CalendarClock size={14} /> Reschedule
                      </button>
                    )}
                    <button
                      type="button"
                      className="success"
                      disabled={status === APPOINTMENT_STATUS.CONFIRMED || status === APPOINTMENT_STATUS.DISRUPTED}
                      onClick={() => onConfirm(appointment)}
                    >
                      <Check size={14} /> Confirm
                    </button>
                    <button
                      type="button"
                      className="danger"
                      disabled={status === APPOINTMENT_STATUS.REJECTED || status === APPOINTMENT_STATUS.DISRUPTED}
                      onClick={() => { setRejectingId(appointment.id); setReasonDraft(appointment.rejectionReason || ''); }}
                    >
                      <X size={14} /> Reject
                    </button>
                    {terminal && onReopen && (
                      <button type="button" className="ghost" onClick={() => onReopen(appointment)}>
                        <RotateCcw size={14} /> Reopen for demo
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
