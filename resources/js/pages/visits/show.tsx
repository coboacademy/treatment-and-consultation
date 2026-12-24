import { Head, Link } from '@inertiajs/react';
import { ArrowBack, CalendarMonth } from '@mui/icons-material';
import { Box } from '@mui/material';

import { formatDate } from '@/utils/format';
import { getKhmerName } from '@/utils/helpers';

import ConsultationSection from './partials/consultation-section';
import MedicationSection from './partials/medication-section';
import ParaClinicSection from './partials/para-clinic-section';
import PrescriptionSection from './partials/prescription-section';
import SurveillanceSection from './partials/surveillance-section';
import type {
  VisitConsultation,
  VisitData,
  VisitMedicationOrder,
  VisitParaClinicRequest,
  VisitPatient,
  VisitPrescription,
  VisitSurveillance,
} from './partials/types';

type Props = {
  visit: VisitData;
  patient: VisitPatient;
  consultations: VisitConsultation[];
  medicationOrders: VisitMedicationOrder[];
  prescriptions: VisitPrescription[];
  surveillance: VisitSurveillance[];
  paraclinicRequests: VisitParaClinicRequest[];
};

const VisitShow = ({
  visit,
  patient,
  consultations,
  medicationOrders,
  prescriptions,
  surveillance,
  paraclinicRequests,
}: Props) => {
  const patientName = getKhmerName(patient);
  const hasRecords = [
    consultations,
    medicationOrders,
    prescriptions,
    surveillance,
    paraclinicRequests,
  ].some((records) => records.length > 0);

  return (
    <>
      <Head title={`Visit - ${patientName}`} />

      <Box>
        <Link
          href={route('patients.show', patient.id)}
          aria-label="Back to patient"
        >
          <ArrowBack sx={{ fontSize: 20 }} />
        </Link>
        <Box>
          <CalendarMonth sx={{ fontSize: 20 }} />
        </Box>
        <Box>{patientName}</Box>
        <Box>{visit.type}</Box>
        <Box>{formatDate(visit.visit_date)}</Box>
        <Box>&middot; {visit.status}</Box>
      </Box>

      <ConsultationSection consultations={consultations} />
      <MedicationSection medicationOrders={medicationOrders} />
      <PrescriptionSection prescriptions={prescriptions} />
      <SurveillanceSection surveillance={surveillance} />
      <ParaClinicSection requests={paraclinicRequests} />

      {!hasRecords && (
        <Box>
          <CalendarMonth sx={{ fontSize: 40 }} />
          <Box>No records</Box>
          <Box>This visit has no associated records.</Box>
        </Box>
      )}
    </>
  );
};

export default VisitShow;
