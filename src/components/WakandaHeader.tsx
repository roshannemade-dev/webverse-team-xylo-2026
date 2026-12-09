import { Activity, Droplets, Stethoscope, TriangleAlert, Users } from 'lucide-react';
import { useCareConnectState } from '../state/careconnectStore';
import {
  availableDoctorCount,
  disruptedAppointmentCount,
  normalizeRequestStatus,
} from '../types/careconnect';
import { getAvailableVolunteerCount, useAssistance } from './assistance/store';

/**
 * Doomsday UI Challenge — Wakanda Medical Response System.
 * Live administrative command bar visible in every role workspace:
 * available professionals, disrupted appointments (red alert), pending
 * medical assistance, and available volunteers.
 */
export default function WakandaHeader() {
  const { requests, appointments, doctorAvailability } = useCareConnectState();
  const { blood } = useAssistance();

  const availableDoctors = availableDoctorCount(doctorAvailability);
  const disrupted = disruptedAppointmentCount(appointments);
  const pendingAssistance =
    blood.filter((request) => request.status !== 'Delivered / Fulfilled').length +
    requests.filter((request) => {
      const status = normalizeRequestStatus(request.status);
      return status !== 'Completed' && status !== 'Rejected';
    }).length;
  const availableVolunteers = getAvailableVolunteerCount();

  const metrics = [
    {
      key: 'doctors',
      label: 'Available Healthcare Professionals',
      value: availableDoctors,
      hint: 'Doctors accepting new bookings',
      Icon: Stethoscope,
      alert: false,
    },
    {
      key: 'disrupted',
      label: 'Disrupted Appointments',
      value: disrupted,
      hint: disrupted > 0 ? 'Patients need to reschedule' : 'No disruptions right now',
      Icon: TriangleAlert,
      alert: disrupted > 0,
    },
    {
      key: 'assistance',
      label: 'Pending Medical Assistance',
      value: pendingAssistance,
      hint: 'Blood & supply requests awaiting response',
      Icon: Droplets,
      alert: false,
    },
    {
      key: 'volunteers',
      label: 'Available Volunteers',
      value: availableVolunteers,
      hint: 'Peer donors & community volunteers ready',
      Icon: Users,
      alert: false,
    },
  ];

  return (
    <section className="wakanda-bar" aria-label="Wakanda Medical Response System — live command metrics">
      <div className="wakanda-heading">
        <span className="wakanda-live" aria-hidden="true">
          <Activity size={15} />
        </span>
        <div>
          <div className="wakanda-kicker">LIVE COMMAND</div>
          <h2>Wakanda Medical Response System</h2>
        </div>
        <span className="wakanda-badge">ALL ROLES · REAL-TIME</span>
      </div>

      <div className="wakanda-metrics">
        {metrics.map(({ key, label, value, hint, Icon, alert }) => (
          <article className={`wakanda-metric ${alert ? 'alert' : ''}`} key={key}>
            <span className="wakanda-metric-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <div>
              <small>{label}</small>
              <b aria-live="polite">{value}</b>
              <p>{hint}</p>
            </div>
            {alert && <span className="wakanda-alert-tag">ACTION NEEDED</span>}
          </article>
        ))}
      </div>
    </section>
  );
}
