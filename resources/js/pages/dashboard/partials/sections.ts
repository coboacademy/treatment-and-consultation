import { APPOINTMENT_TYPES } from '@/config/appointment-types';
import {
  APPOINTMENT_STATUS,
  DOSE_STATUS,
  PAYMENT_STATUS,
  STOCK_WARNING,
  VISIT_STATUS,
  type StatusBadge,
} from '@/config/status-badges';
import type {
  IDashboardAppointment,
  IDashboardDose,
  IDashboardInvoice,
  IDashboardPatient,
  IDashboardPaymentWeek,
  IDashboardStockWarning,
  IDashboardVaccinationAlert,
  IDashboardVisit,
  IDashboardVisitDay,
} from '@/interfaces';
import {
  formatCreatedDateTime,
  formatDate,
  formatPrice,
  getStockLabel,
} from '@/utils/format';
import { getKhmerName } from '@/utils/helpers';

import type { DashboardRow } from './dashboard-section';
import type { Summary } from './summary-strip';

export type DashboardData = {
  appointments: IDashboardAppointment[] | null;
  openVisits: IDashboardVisit[] | null;
  dosesDue: IDashboardDose[] | null;
  vaccinationDueAlerts: IDashboardVaccinationAlert[] | null;
  unpaidInvoices: IDashboardInvoice[] | null;
  stockWarnings: IDashboardStockWarning[] | null;
  visitTrend: IDashboardVisitDay[] | null;
  weeklyPayments: IDashboardPaymentWeek[] | null;
};

type Section = Summary & {
  emptyText: string;
  rows: DashboardRow[];
};

const getPatientName = (patient: IDashboardPatient) => {
  const englishName = [patient.first_name, patient.last_name]
    .filter(Boolean)
    .join(' ');
  const khmerName = getKhmerName(patient);

  return englishName ? `${khmerName} (${englishName})` : khmerName;
};

const isLeftOpen = ({ type, days_open }: IDashboardVisit) =>
  type === 'OPD' && days_open > 0;

const getDaysText = (days: number) => {
  if (days === 0) {
    return 'today';
  }

  return days === 1 ? '1 day' : `${days} days`;
};

const getUrgentNote = (
  count: number,
  text: string,
  badge: StatusBadge,
): Pick<Section, 'note' | 'noteSx'> => ({
  note: `${count} ${text}`,
  noteSx: count > 0 ? badge.sx : APPOINTMENT_STATUS.completed.sx,
});

const getOverdueNote = (items: { is_overdue: boolean }[]) =>
  getUrgentNote(
    items.filter(({ is_overdue }) => is_overdue).length,
    'overdue',
    DOSE_STATUS.overdue,
  );

const getAppointmentSection = (
  appointments: IDashboardAppointment[],
): Section => ({
  title: "Today's appointments",
  emptyText: 'No appointments today',
  count: appointments.filter(({ status }) => status === 'scheduled').length,
  note: `of ${appointments.length} still scheduled`,
  rows: appointments.map(({ id, patient, appointment_time, type, status }) => {
    const typeLabel =
      APPOINTMENT_TYPES.find(({ value }) => value === type)?.label ?? type;

    return {
      id,
      href: route('patients.show', patient.id),
      title: getPatientName(patient),
      details: `${appointment_time?.slice(0, 5) ?? 'No time'} · ${typeLabel}`,
      badges: [APPOINTMENT_STATUS[status]],
    };
  }),
});

const getVisitSection = (visits: IDashboardVisit[]): Section => ({
  title: 'Open visits',
  emptyText: 'No open visits',
  count: visits.length,
  ...getUrgentNote(
    visits.filter(isLeftOpen).length,
    'not closed',
    VISIT_STATUS.not_closed,
  ),
  rows: visits.map((visit) => ({
    id: visit.id,
    href: route('patients.show', {
      patient: visit.patient.id,
      visit: visit.id,
    }),
    title: getPatientName(visit.patient),
    details: `${visit.type} · Started ${formatCreatedDateTime(visit.created_at)}`,
    value: getDaysText(visit.days_open),
    badges: isLeftOpen(visit) ? [VISIT_STATUS.not_closed] : [],
  })),
});

const getDoseSection = (doses: IDashboardDose[]): Section => ({
  title: 'Medicine doses due',
  emptyText: 'No doses due today',
  count: doses.length,
  ...getOverdueNote(doses),
  rows: doses.map((dose) => ({
    id: dose.id,
    href: route('patients.show', {
      patient: dose.patient.id,
      visit: dose.visit_id,
      tab: 'medication-administration',
    }),
    title: getPatientName(dose.patient),
    details: `${dose.medicine ?? 'Unknown medicine'} · ${dose.dosage} ${dose.unit} · ${formatCreatedDateTime(dose.scheduled_at)}`,
    badges: dose.is_overdue ? [DOSE_STATUS.overdue] : [],
  })),
});

const getVaccinationSection = (
  alerts: IDashboardVaccinationAlert[],
): Section => ({
  title: 'Vaccinations due',
  emptyText: 'No vaccinations due within 7 days',
  count: alerts.length,
  ...getOverdueNote(alerts),
  rows: alerts.map((alert) => ({
    id: `${alert.patient.id}-${alert.vaccine_name}-${alert.dose_number}-${alert.due_date}`,
    href: route('patients.show', {
      patient: alert.patient.id,
      tab: 'vaccination',
    }),
    title: getPatientName(alert.patient),
    details: `${alert.vaccine_name} · Dose ${alert.dose_number} of ${alert.total_doses} · Due ${formatDate(alert.due_date)}`,
    badges: alert.is_overdue ? [DOSE_STATUS.overdue] : [],
  })),
});

const getInvoiceSection = (invoices: IDashboardInvoice[]): Section => {
  const totalOwed = invoices.reduce((total, { balance }) => total + balance, 0);

  return {
    title: 'Unpaid invoices',
    emptyText: 'No unpaid invoices',
    count: invoices.length,
    note: `${formatPrice(totalOwed)} owed`,
    rows: invoices.map(({ id, patient, number, date, status, balance }) => ({
      id,
      href: route('patients.show', {
        patient: patient.id,
        section: 'billing',
      }),
      title: getPatientName(patient),
      details: `${number} · ${formatDate(date)}`,
      value: formatPrice(balance),
      badges: [PAYMENT_STATUS[status]],
    })),
  };
};

const getStockSection = (medicines: IDashboardStockWarning[]): Section => {
  const expiredCount = medicines.filter(({ stock_warnings }) =>
    stock_warnings.includes('expired'),
  ).length;

  return {
    title: 'Stock warnings',
    emptyText: 'No stock warnings',
    count: medicines.length,
    ...getUrgentNote(expiredCount, 'with expired stock', STOCK_WARNING.expired),
    rows: medicines.map((medicine) => ({
      id: medicine.id,
      href: route('medicines.show', medicine.id),
      title: medicine.label,
      details: `${getStockLabel(medicine)} available`,
      badges: medicine.stock_warnings.map((warning) => STOCK_WARNING[warning]),
    })),
  };
};

export const getDashboardSections = (data: DashboardData): Section[] =>
  [
    data.appointments && getAppointmentSection(data.appointments),
    data.openVisits && getVisitSection(data.openVisits),
    data.dosesDue && getDoseSection(data.dosesDue),
    data.vaccinationDueAlerts &&
    getVaccinationSection(data.vaccinationDueAlerts),
    data.unpaidInvoices && getInvoiceSection(data.unpaidInvoices),
    data.stockWarnings && getStockSection(data.stockWarnings),
  ].filter((section) => section !== null);
