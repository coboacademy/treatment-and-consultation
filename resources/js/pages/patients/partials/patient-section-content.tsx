import { Deferred } from '@inertiajs/react';

import type { IPatient } from '@/interfaces';

import TabLoading from './tab-loading';
import PatientBillingTab from './tabs/billing';
import MedicalHistory from './tabs/medical-history';
import VaccinationTab from './tabs/vaccination';
import VisitHistory from './tabs/visit-history';

export type PatientSection =
  | 'medical-history'
  | 'visit-history'
  | 'vaccination'
  | 'billing';

type Props = {
  patient: IPatient;
  section: PatientSection;
  isVisitPanelOpen: boolean;
  onVisitPanelOpenChange: (isOpen: boolean) => void;
};

const PatientSectionContent = ({
  section,
  patient,
  isVisitPanelOpen,
  onVisitPanelOpenChange,
}: Props) => {
  switch (section) {
    case 'medical-history':
      return (
        <Deferred data="medicalHistory" fallback={<TabLoading />}>
          <MedicalHistory patientId={patient.id} />
        </Deferred>
      );
    case 'vaccination':
      return (
        <Deferred
          data={['vaccineCourses', 'vaccineOptions', 'medicationRoutes']}
          fallback={<TabLoading />}
        >
          <VaccinationTab patient={patient} />
        </Deferred>
      );
    case 'billing':
      return (
        <Deferred data="patientBilling" fallback={<TabLoading />}>
          <PatientBillingTab patientId={patient.id} />
        </Deferred>
      );
    case 'visit-history':
      return (
        <VisitHistory
          patient={patient}
          isPanelOpen={isVisitPanelOpen}
          onPanelOpenChange={onVisitPanelOpenChange}
        />
      );
  }
};

export default PatientSectionContent;
