import { useMemo, useState, type ComponentType } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Droplets,
  HeartPulse,
  Inbox,
  Sparkles,
  Stethoscope,
  TriangleAlert,
  Users,
} from 'lucide-react';
import {
  APPOINTMENT_STATUS,
  DEFAULT_REJECTION_REASON,
  availableDoctorCount,
  nextReferenceId,
  normalizeAppointmentStatus,
  type AppointmentItem,
  type Role,
} from '../../types/careconnect';
import {
  patchAppointment,
  seedProviderDemo,
  useCareConnectState,
} from '../../state/careconnectStore';
import ProviderAppointmentRequests, { type ProviderAppointmentQueueProps } from './ProviderAppointmentRequests';
import ProviderDoctorAvailability from './ProviderDoctorAvailability';
import ProviderRescheduleModal from './ProviderRescheduleModal';
import ProviderRequestDesk from './ProviderRequestDesk';
import './provider.css';

export type ProviderDashboardProps = {
  onSwitchRole?: (role: Role) => void;
  onNotify?: (message: string) => void;
  /** Appointments team can supply src/components/appointments/ProviderAppointments.tsx here. */
  AppointmentQueue?: ComponentType<ProviderAppointmentQueueProps>;
};

/**
 * Provider workspace — appointment requests and Provider-routed assistance.
 * Blood donation requests stay on the Volunteer side of the demo.
 */
export default function ProviderDashboard({
  onSwitchRole,
  onNotify,
  AppointmentQueue,
}: ProviderDashboardProps) {
  const { appointments, doctorAvailability } = useCareConnectState();
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentItem | null>(null);
  const AppointmentQueueComponent = AppointmentQueue ?? ProviderAppointmentRequests;

  const pendingAppointments = useMemo(
    () => appointments.filter((a) => normalizeAppointmentStatus(a.status) === APPOINTMENT_STATUS.PENDING),
    [appointments],
  );
  const confirmedAppointments = useMemo(
    () => appointments.filter((a) => normalizeAppointmentStatus(a.status) === APPOINTMENT_STATUS.CONFIRMED),
    [appointments],
  );
  const disruptedAppointments = useMemo(
    () => appointments.filter((a) => normalizeAppointmentStatus(a.status) === APPOINTMENT_STATUS.DISRUPTED),
    [appointments],
  );

  const stats = [
    {
      label: 'PENDING APPOINTMENTS',
      value: pendingAppointments.length,
      hint: 'Waiting for your confirm or reject',
      icon: <Clock3 size={20} />,
      tone: 'lavender',
    },
    {
      label: 'CONFIRMED APPOINTMENTS',
      value: confirmedAppointments.length,
      hint: 'Accepted and shared with patients',
      icon: <CheckCircle2 size={20} />,
      tone: 'mint',
    },
    {
      label: 'DISRUPTED APPOINTMENTS',
      value: disruptedAppointments.length,
      hint:
        disruptedAppointments.length > 0
          ? 'Doctor unavailable — patients must reschedule'
          : 'No patient bookings disrupted',
      icon: <TriangleAlert size={20} />,
      tone: 'alert',
    },
    {
      label: 'TOTAL RECEIVED',
      value: appointments.length,
      hint: `Appointment requests · ${availableDoctorCount(doctorAvailability)} doctors available`,
      icon: <Inbox size={20} />,
      tone: 'blue',
    },
  ];

  const confirmAppointment = (appointment: AppointmentItem) => {
    const referenceId = nextReferenceId(appointments, appointment.referenceId);
    patchAppointment(appointment.id, {
      status: APPOINTMENT_STATUS.CONFIRMED,
      referenceId,
      rejectionReason: undefined,
      handledAt: new Date().toISOString(),
    });
    onNotify?.(`Appointment ${referenceId} confirmed. The Patient workspace now shows Confirmed.`);
  };

  const rejectAppointment = (appointment: AppointmentItem, reason?: string) => {
    patchAppointment(appointment.id, {
      status: APPOINTMENT_STATUS.REJECTED,
      rejectionReason: reason?.trim() || DEFAULT_REJECTION_REASON,
      referenceId: undefined,
      handledAt: new Date().toISOString(),
    });
    onNotify?.('Appointment rejected with the reason. The Patient workspace now shows it under the doctor’s name.');
  };

  const reopenAppointment = (appointment: AppointmentItem) => {
    patchAppointment(appointment.id, {
      status: APPOINTMENT_STATUS.PENDING,
      referenceId: undefined,
      rejectionReason: undefined,
      handledAt: undefined,
    });
    onNotify?.('Appointment reopened as Pending for this demo.');
  };

  const loadSample = () => {
    const result = seedProviderDemo();
    onNotify?.(
      result.requestsAdded || result.appointmentsAdded
        ? 'Sample patient requests loaded. The blood request was routed to Volunteers only.'
        : 'Sample patient requests are already loaded.',
    );
  };

  return (
    <div className="provider-dashboard workspace">
      <section className="provider-heading">
        <div>
          <div className="provider-eyebrow"><span /> PROVIDER WORKSPACE</div>
          <h1>Incoming appointment requests <span>✦</span></h1>
          <p>Review appointment requests sent by patients, confirm or reject them with a reason, and the patient sees the update right away.</p>
        </div>
        <div className="provider-role-badge"><Stethoscope size={18} /> Provider dashboard</div>
      </section>

      <div className="provider-overview provider-overview-4" aria-label="Provider appointment overview">
        {stats.map((stat) => (
          <article className={`provider-stat ${stat.tone}`} key={stat.label}>
            <span className="provider-stat-icon">{stat.icon}</span>
            <div>
              <small>{stat.label}</small>
              <b aria-live="polite">{stat.value}</b>
              <p>{stat.hint}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="provider-content-grid">
        <section className="provider-main-card" id="provider-appointments" aria-label="Appointment requests">
          <AppointmentQueueComponent
            appointments={appointments}
            onConfirm={confirmAppointment}
            onReject={rejectAppointment}
            onReopen={reopenAppointment}
            onSwitchRole={onSwitchRole}
            onLoadSample={loadSample}
            onReschedule={setRescheduleTarget}
          />
        </section>

        <aside className="provider-side" aria-label="Provider guidance">
          <section className="provider-side-card provider-routing-card">
            <div className="provider-side-title">
              <span className="provider-side-icon"><HeartPulse size={18} /></span>
              <div><div className="provider-kicker">SHARED ROUTING</div><h3>What reaches Provider</h3></div>
            </div>
            <ul className="provider-routing-list">
              <li><span className="provider-route-icon mint"><CalendarDays size={15} /></span><div><b>Appointment requests</b><small>Provider queue — confirm or reject</small></div></li>
              <li><span className="provider-route-icon volunteer"><Droplets size={15} /></span><div><b>Blood donation</b><small>Volunteer dashboard</small></div></li>
              <li><span className="provider-route-icon blue"><Users size={15} /></span><div><b>Service requests</b><small>Provider request desk</small></div></li>
            </ul>
          </section>

          <section className="provider-side-card provider-workflow-card">
            <div className="provider-side-title">
              <span className="provider-side-icon"><Sparkles size={18} /></span>
              <div><div className="provider-kicker">TEAM DEMO FLOW</div><h3>Verify the handoff</h3></div>
            </div>
            <ol className="provider-workflow-list">
              <li><span><Users size={14} /></span>Patient books an appointment with a doctor.</li>
              <li><span><Inbox size={14} /></span>Provider confirms it, or rejects it with a reason.</li>
              <li><span><CheckCircle2 size={14} /></span>Patient sees the status, day, time, and hospital address — or the doctor's reason.</li>
            </ol>
            <p className="provider-workflow-note"><CheckCircle2 size={14} /> Provider assistance requests appear in the desk below.</p>
            <div className="provider-side-actions">
              {onSwitchRole && (
                <button type="button" className="provider-button" onClick={() => onSwitchRole('Patient')}>
                  Open Patient workspace <ArrowRight size={14} />
                </button>
              )}
              <button type="button" className="provider-button ghost" onClick={loadSample}>Load sample requests</button>
            </div>
          </section>
        </aside>
      </div>

      {rescheduleTarget && (
        <ProviderRescheduleModal
          appointment={rescheduleTarget}
          doctorAvailability={doctorAvailability}
          onClose={() => setRescheduleTarget(null)}
          onDone={(message) => {
            setRescheduleTarget(null);
            onNotify?.(message);
          }}
        />
      )}

      <ProviderDoctorAvailability onNotify={onNotify} />

      <ProviderRequestDesk onNotify={onNotify} />
    </div>
  );
}
