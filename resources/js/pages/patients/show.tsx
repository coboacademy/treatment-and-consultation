import { Deferred, Head, usePage } from '@inertiajs/react';
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useState, type SyntheticEvent } from 'react';

import PatientInfo from '@/components/common/patient-info';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPatient } from '@/interfaces';
import type { Permission } from '@/types';
import TabLoading from './partials/tab-loading';
import MedicalHistory from './partials/tabs/medical-history';
import VaccinationTab from './partials/tabs/vaccination';
import VisitHistory from './partials/tabs/visit-history';

type PatientSection = 'medical-history' | 'visit-history' | 'vaccination';

type PatientSectionDefinition = {
  key: PatientSection;
  label: string;
  permission: Permission;
};

type Props = {
  patient: IPatient;
};

type PatientSectionContentProps = Props & {
  section: PatientSection;
  isVisitPanelOpen: boolean;
  onVisitPanelOpenChange: (isOpen: boolean) => void;
};

const PATIENT_SECTIONS: PatientSectionDefinition[] = [
  {
    key: 'medical-history',
    label: 'Medical History',
    permission: 'view_medical_history',
  },
  {
    key: 'visit-history',
    label: 'Visit History',
    permission: 'view_visit',
  },
  {
    key: 'vaccination',
    label: 'Vaccination',
    permission: 'view_vaccination',
  },
];

const getRequestedSection = () => {
  const params = new URLSearchParams(window.location.search);
  const section = params.get('section');

  if (section) {
    return section;
  }

  if (params.get('tab') === 'vaccination') {
    return 'vaccination';
  }

  const isVisitLink = params.has('visit') || params.has('tab');

  return isVisitLink ? 'visit-history' : 'medical-history';
};

const getInitialSection = (
  visibleSections: PatientSectionDefinition[],
): PatientSection | undefined => {
  const requestedSection = getRequestedSection();
  const initialSection =
    visibleSections.find(({ key }) => key === requestedSection) ??
    visibleSections[0];

  return initialSection?.key;
};

const PatientSectionContent = ({
  section,
  patient,
  isVisitPanelOpen,
  onVisitPanelOpenChange,
}: PatientSectionContentProps) => {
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
          data={['vaccineCourses', 'vaccineOptions']}
          fallback={<TabLoading />}
        >
          <VaccinationTab patient={patient} />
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

const PatientShow = ({ patient }: Props) => {
  const { latestWeight, activeAllergies } = usePage<{
    latestWeight: number | null;
    activeAllergies: string[];
  }>().props;
  const { can } = usePermissions();
  const visibleSections = PATIENT_SECTIONS.filter(({ permission }) =>
    can(permission),
  );
  const [activeSection, setActiveSection] = useState(() =>
    getInitialSection(visibleSections),
  );
  const [isVisitPanelOpen, setIsVisitPanelOpen] = useState(false);

  const handleSectionChange = (_: SyntheticEvent, section: PatientSection) => {
    setActiveSection(section);
    const url = new URL(window.location.href);
    url.searchParams.set('section', section);

    if (section === 'medical-history') {
      url.searchParams.delete('tab');
    }

    window.history.replaceState({}, '', url);
  };

  return (
    <Box
      sx={{
        height: '100%',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      <Head title="Patient Detail" />

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          p: 3,
        }}
      >
        <Box sx={{ mb: 3, flexShrink: 0, maxHeight: '50%', overflowY: 'auto' }}>
          <PatientInfo
            patient={patient}
            latestWeight={latestWeight}
            activeAllergies={activeAllergies}
          />
        </Box>

        <Stack sx={{ flex: 1, minHeight: 0 }}>
          <Tabs
            aria-label="Patient sections"
            sx={{ flexShrink: 0 }}
            value={activeSection ?? false}
            onChange={handleSectionChange}
            variant="scrollable"
            scrollButtons="auto"
          >
            {visibleSections.map(({ key, label }) => (
              <Tab
                key={key}
                id={`patient-${key}-tab`}
                value={key}
                aria-controls="patient-detail-panel"
                label={label}
              />
            ))}
          </Tabs>

          <Box
            key={activeSection}
            role="tabpanel"
            id="patient-detail-panel"
            aria-labelledby={`patient-${activeSection}-tab`}
            sx={{
              flex: 1,
              minHeight: 0,
              minWidth: 0,
              bgcolor: 'background.paper',
              border: 1,
              borderTop: 0,
              borderColor: 'divider',
              borderRadius: 1,
              borderTopLeftRadius: 0,
              borderTopRightRadius: 0,
              overflow: 'auto',
              scrollbarGutter:
                activeSection === 'visit-history' ? 'auto' : 'stable',
            }}
          >
            {activeSection ? (
              <PatientSectionContent
                section={activeSection}
                patient={patient}
                isVisitPanelOpen={isVisitPanelOpen}
                onVisitPanelOpenChange={setIsVisitPanelOpen}
              />
            ) : (
              <Typography sx={{ p: 3, color: 'text.secondary' }}>
                Your role does not include any section of the patient record.
              </Typography>
            )}
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};

export default PatientShow;
