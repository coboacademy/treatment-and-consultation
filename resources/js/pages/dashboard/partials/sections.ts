import {
  AccountBalanceWalletOutlined,
  CalendarMonthOutlined,
  GroupsOutlined,
  Inventory2Outlined,
  LocalHospitalOutlined,
  MedicationOutlined,
  PaymentsOutlined,
  VaccinesOutlined,
} from '@mui/icons-material';
import { orange, purple } from '@mui/material/colors';

import { getAppointmentTypeLabel } from '@/config/appointment-types';
import {
  APPOINTMENT_STATUS,
  DOSE_STATUS,
  PAYMENT_STATUS,
  STOCK_WARNING,
  VISIT_STATUS,
} from '@/config/status-badges';
import type {
  IDashboardAppointment,
  IDashboardDose,
  IDashboardInvoice,
  IDashboardPatient,
  IDashboardPaymentDay,
  IDashboardStockWarning,
  IDashboardVaccinationAlert,
  IDashboardVisit,
  IDashboardVisitDay,
  IDoctor,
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

type Lists = {
  appointments: IDashboardAppointment[] | null;
  openVisits: IDashboardVisit[] | null;
  dosesDue: IDashboardDose[] | null;
  vaccinationDueAlerts: IDashboardVaccinationAlert[] | null;
  unpaidInvoices: IDashboardInvoice[] | null;
  stockWarnings: IDashboardStockWarning[] | null;
};

export type SectionKey = keyof Lists;

type Comparison = { today: number; yesterday: number };

export type DashboardData = Lists & {
  summaries: Partial<Record<SectionKey, { count: number; detail: number }>>;
  patientSummary: Comparison | null;
  paymentSummary: Comparison | null;
  today: string;
  updatedAt: string;
  doctors: IDoctor[] | null;
  mine: boolean;
  canFilter: boolean;
  period: '7' | '30' | '90' | 'year';
  expanded: SectionKey | null;
  page: number;
  pageSize: number;
  visitTrend: IDashboardVisitDay[] | null;
  dailyPayments: IDashboardPaymentDay[] | null;
};

export type Section = Summary & {
  key: SectionKey;
  count: number;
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

const getAppointmentRows = (
  appointments: IDashboardAppointment[],
): DashboardRow[] =>
  appointments.map(({ id, patient, appointment_time, type, status }) => ({
    id,
    href: route('patients.show', {
      patient: patient.id,
      section: 'appointments',
    }),
    title: getPatientName(patient),
    details: `${appointment_time?.slice(0, 5) ?? 'No time'} · ${getAppointmentTypeLabel(type)}`,
    badges: [APPOINTMENT_STATUS[status]],
  }));

const getVisitRows = (visits: IDashboardVisit[]): DashboardRow[] =>
  visits.map((visit) => ({
    id: visit.id,
    href: route('patients.show', {
      patient: visit.patient.id,
      visit: visit.id,
    }),
    title: getPatientName(visit.patient),
    details: `${visit.type} · Started ${formatCreatedDateTime(visit.created_at)}`,
    value: getDaysText(visit.days_open),
    badges: isLeftOpen(visit) ? [VISIT_STATUS.not_closed] : [],
  }));

const getDoseRows = (doses: IDashboardDose[]): DashboardRow[] =>
  doses.map((dose) => ({
    id: dose.id,
    href: route('patients.show', {
      patient: dose.patient.id,
      visit: dose.visit_id,
      tab: 'medication-administration',
    }),
    title: getPatientName(dose.patient),
    details: `${dose.medicine ?? 'Unknown medicine'} · ${dose.dosage} ${dose.unit} · ${formatCreatedDateTime(dose.scheduled_at)}`,
    badges: dose.is_overdue ? [DOSE_STATUS.overdue] : [],
  }));

const getVaccinationRows = (
  alerts: IDashboardVaccinationAlert[],
): DashboardRow[] =>
  alerts.map((alert) => ({
    id: `${alert.patient.id}-${alert.vaccine_name}-${alert.dose_number}-${alert.due_date}`,
    href: route('patients.show', {
      patient: alert.patient.id,
      tab: 'vaccination',
    }),
    title: getPatientName(alert.patient),
    details: `${alert.vaccine_name} · Dose ${alert.dose_number} of ${alert.total_doses} · Due ${formatDate(alert.due_date)}`,
    badges: alert.is_overdue ? [DOSE_STATUS.overdue] : [],
  }));

const getInvoiceRows = (invoices: IDashboardInvoice[]): DashboardRow[] =>
  invoices.map(({ id, patient, number, date, status, balance }) => ({
    id,
    href: route('patients.show', {
      patient: patient.id,
      section: 'billing',
    }),
    title: getPatientName(patient),
    details: `${number} · ${formatDate(date)}`,
    value: formatPrice(balance),
    badges: [PAYMENT_STATUS[status]],
  }));

const getStockRows = (medicines: IDashboardStockWarning[]): DashboardRow[] =>
  medicines.map((medicine) => ({
    id: medicine.id,
    href: route('medicines.show', medicine.id),
    title: medicine.label,
    details: `${getStockLabel(medicine)} available`,
    badges: medicine.stock_warnings.map((warning) => STOCK_WARNING[warning]),
  }));

export const getDashboardSections = (data: DashboardData): Section[] => {
  const sections: Section[] = [];

  for (const key of Object.keys(data.summaries) as SectionKey[]) {
    const summary = data.summaries[key];

    if (!summary) {
      continue;
    }

    const { count, detail } = summary;
    const base = { key, count, value: count, target: key };

    switch (key) {
      case 'appointments':
        sections.push({
          ...base,
          title: "Today's appointments",
          icon: CalendarMonthOutlined,
          color: 'primary.main',
          note: `${detail} still scheduled`,
          rows: getAppointmentRows(data.appointments ?? []),
        });
        break;
      case 'openVisits':
        sections.push({
          ...base,
          title: 'Open visits',
          icon: LocalHospitalOutlined,
          color: 'primary.main',
          note: `${detail} left open overnight`,
          urgent: detail > 0,
          rows: getVisitRows(data.openVisits ?? []),
        });
        break;
      case 'dosesDue':
        sections.push({
          ...base,
          title: 'Medicine doses due',
          icon: MedicationOutlined,
          color: 'primary.main',
          note: `${detail} overdue`,
          urgent: detail > 0,
          rows: getDoseRows(data.dosesDue ?? []),
        });
        break;
      case 'vaccinationDueAlerts':
        sections.push({
          ...base,
          title: 'Vaccinations due',
          icon: VaccinesOutlined,
          color: purple[700],
          note: `${detail} overdue · Next 7 days`,
          urgent: detail > 0,
          rows: getVaccinationRows(data.vaccinationDueAlerts ?? []),
        });
        break;
      case 'unpaidInvoices':
        sections.push({
          ...base,
          title: 'Unpaid invoices',
          icon: AccountBalanceWalletOutlined,
          color: orange[800],
          value: formatPrice(detail),
          note: `${count} unpaid invoices`,
          rows: getInvoiceRows(data.unpaidInvoices ?? []),
        });
        break;
      case 'stockWarnings':
        sections.push({
          ...base,
          title: 'Stock warnings',
          icon: Inventory2Outlined,
          color: orange[800],
          note: `${detail} with expired stock`,
          urgent: detail > 0,
          rows: getStockRows(data.stockWarnings ?? []),
        });
    }
  }

  return sections;
};

const comparison = ({ today, yesterday }: Comparison) => {
  if (!yesterday) {
    return 'Yesterday: 0';
  }

  const change = Math.round(((today - yesterday) / yesterday) * 100);

  return `${change > 0 ? '+' : ''}${change}% vs yesterday`;
};

export const getCards = (
  data: DashboardData,
  sections: Section[],
  nursing: boolean,
) => {
  const cards: Summary[] = [];

  if (data.patientSummary) {
    cards.push({
      title: "Today's patients",
      icon: GroupsOutlined,
      color: 'primary.main',
      value: data.patientSummary.today,
      note: comparison(data.patientSummary),
      href: route('patients.index', { visitedToday: 1 }),
    });
  }

  const clinical = sections.filter(
    ({ key }) => key === 'dosesDue' || key === 'vaccinationDueAlerts',
  );

  for (const section of sections) {
    if (section.key === 'appointments' || section.key === 'openVisits') {
      cards.push(section);
    }
  }

  if (data.paymentSummary) {
    cards.push({
      title: 'Payments today',
      icon: PaymentsOutlined,
      color: 'success.main',
      value: formatPrice(data.paymentSummary.today),
      note: comparison(data.paymentSummary),
      target: 'payments',
    });
  }

  for (const section of sections) {
    if (section.key === 'unpaidInvoices') {
      cards.push({ ...section, title: 'Outstanding balance' });
    }

    if (section.key === 'stockWarnings') {
      cards.push(section);
    }
  }

  return (nursing ? [...clinical, ...cards] : [...cards, ...clinical]).slice(
    0,
    6,
  );
};
