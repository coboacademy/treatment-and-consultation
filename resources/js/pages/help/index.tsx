import { Head, Link } from '@inertiajs/react';
import {
  Group as Users,
  CalendarMonth as Calendar,
  Medication as Pill,
  Vaccines as Syringe,
  Assignment as ClipboardList,
  MedicalServices as Stethoscope,
  MonitorHeart as Activity,
  Description as FileText,
  ReceiptLong,
  ChevronRight,
} from '@mui/icons-material';
import { Box, Card, Stack, Typography } from '@mui/material';
import { usePermissions } from '@/hooks/use-permissions';
import type { Permission } from '@/types';
interface HelpSection {
  icon: typeof Users;
  title: string;
  description: string;
  link?: { href: string; permission: Permission };
  items: string[];
}
const sections: HelpSection[] = [
  {
    icon: Users,
    title: 'Patients',
    description:
      'Manage patient records, view medical history, and track visits.',
    link: { href: route('patients.index'), permission: 'view_patient' },
    items: [
      'Register new patients with Khmer and English name fields',
      'Upload and view patient attachments (photos, documents)',
      'View complete medical history in a tabbed interface',
      'Search patients by name or phone number',
    ],
  },
  {
    icon: Calendar,
    title: 'Appointments',
    description: 'Schedule and manage patient appointments.',
    link: { href: route('appointments.index'), permission: 'view_appointment' },
    items: [
      'Book a patient with a date, time, and optional doctor',
      "See today's appointments first, or filter by date, doctor, status, or patient",
      'Start a visit when the patient arrives, or mark a vaccination patient as arrived',
      'Cancel, mark no show, or reschedule an appointment',
      'Open an appointment to see if a vaccine is due by its date',
      'Book the next appointment from the patient page',
    ],
  },
  {
    icon: ClipboardList,
    title: 'Consultations',
    description:
      'Record clinical consultations with detailed symptom checklists.',
    link: { href: route('patients.index'), permission: 'view_patient' },
    items: [
      'Create consultations linked to a patient and visit',
      'Document physical exam findings via organized body system checklists',
      'Review past consultations from the patient profile',
      'Edit or update existing consultation records',
    ],
  },
  {
    icon: Activity,
    title: 'Surveillance',
    description: 'Record and track patient vital signs.',
    link: { href: route('patients.index'), permission: 'view_patient' },
    items: [
      'Record vital signs: blood pressure, pulse, temperature, respiratory rate, SpO2',
      'Each surveillance record is linked to an active visit',
      'View historical vital signs in the patient profile',
    ],
  },
  {
    icon: Pill,
    title: 'Medications',
    description: 'Manage medicine catalog and track medication administration.',
    link: { href: route('medicines.index'), permission: 'view_medicine' },
    items: [
      'Maintain a medicine catalog with name, strength, dosage form, unit and price',
      'Enter opening stock and see the batches of a medicine with their expiry dates',
      'Adjust a batch with a reason, such as a count correction or damaged, expired or lost medicine',
      'See which medicines are low, expiring within 90 days or expired, and filter the list by each',
      'See every change to the stock of a medicine in its stock history',
      'Keep a list of the suppliers the clinic buys medicine from',
      'Receive a purchase from a supplier, which adds its medicines to stock',
      'Void a purchase entered by mistake with a reason, as long as none of its stock has been used',
      'Write a prescription and dispense medicine during a visit, which takes it out of stock',
      'Order medication for an inpatient, then hold, resume, stop, or continue the order',
      'Record each dose as provided, missed, or refused',
    ],
  },
  {
    icon: Syringe,
    title: 'Vaccinations',
    description: 'Track vaccination schedules and administer doses.',
    link: { href: route('vaccines.index'), permission: 'view_vaccine' },
    items: [
      'Configure vaccine types with custom dose schedules and age rules',
      'View vaccination due alerts on the dashboard',
      'Record doses administered to patients',
      'Track completed vs. remaining doses per patient',
    ],
  },
  {
    icon: FileText,
    title: 'Para Clinic Requests',
    description: 'Manage lab tests, imaging, and other diagnostic requests.',
    link: {
      href: route('patients.index'),
      permission: 'view_patient',
    },
    items: [
      'Create diagnostic requests with multiple tests',
      'Update request status: Pending → Requested → Completed, or cancel it',
      'Upload lab reports and images in the Attachment tab of the visit',
    ],
  },
  {
    icon: Stethoscope,
    title: 'Visits',
    description: 'Track patient visits (OPD and IPD).',
    link: { href: route('patients.index'), permission: 'view_patient' },
    items: [
      'Start a visit from the patient page, or from an appointment when the patient arrives',
      'A patient has one active visit at a time',
      'OPD (outpatient) and IPD (inpatient) visit types',
      'Admit patients for IPD and close visits when discharged',
      'Medication Orders, Medication Administration and Surveillance tabs only show for IPD visits',
    ],
  },
  {
    icon: ReceiptLong,
    title: 'Billing',
    description: 'Invoice patients and record their payments.',
    link: { href: route('patients.index'), permission: 'view_billing' },
    items: [
      'Consultations, dispensed medicine, para clinic requests and vaccine doses add charges to the Billing section of the patient',
      'Group charges into a numbered invoice, with an optional discount',
      'Record payments by cash, bank transfer/KHQR, or card',
      'Waive a charge that will not be collected, with a reason',
      'Void an invoice or payment made by mistake, with a reason',
      'Print an invoice',
    ],
  },
];
const Help = () => {
  const { can } = usePermissions();

  return (
    <>
      <Head title="Help" />
      <Box sx={{ p: 4, height: '100%', overflowY: 'auto' }}>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          Help
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Learn how to use the clinic management system
        </Typography>
        <Stack spacing={2}>
          {sections.map(({ icon: Icon, ...section }) => (
            <Card key={section.title} variant="outlined" sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={2}>
                <Box
                  sx={{
                    p: 1,
                    height: 'fit-content',
                    bgcolor: 'action.selected',
                    borderRadius: 1,
                  }}
                >
                  <Icon
                    sx={{
                      fontSize: 20,
                      color: 'primary.main',
                    }}
                  />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center' }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                      {section.title}
                    </Typography>
                    {section.link && can(section.link.permission) && (
                      <Link
                        href={section.link.href}
                        style={{ textDecoration: 'none' }}
                      >
                        <Stack direction="row" sx={{ alignItems: 'center' }}>
                          <Typography variant="caption" color="primary">
                            Go to {section.title.toLowerCase()}
                          </Typography>
                          <ChevronRight sx={{ fontSize: 12 }} />
                        </Stack>
                      </Link>
                    )}
                  </Stack>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mb: 1 }}
                  >
                    {section.description}
                  </Typography>
                  <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.5 }}>
                    {section.items.map((item) => (
                      <Typography
                        component="li"
                        key={item}
                        variant="body2"
                        color="text.secondary"
                      >
                        {item}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              </Stack>
            </Card>
          ))}
        </Stack>
      </Box>
    </>
  );
};
export default Help;
