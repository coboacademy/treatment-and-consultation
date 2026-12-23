import { Deferred, Head, usePage } from '@inertiajs/react';
import type { IPatient } from '@/interfaces';
import { usePermissions } from '@/hooks/use-permissions';
import type { Permission } from '@/types';
import { Box, Stack, Tab, Tabs, Typography } from '@mui/material';
import { useState, type SyntheticEvent } from 'react';
import PatientInfo from '@/components/common/patient-info';
import TabLoading from './partials/tab-loading';
import MedicalHistory from './partials/tabs/medical-history';
import VaccinationTab from './partials/tabs/vaccination';
import VisitHistory from './partials/tabs/visit-history';
type PatientSection = 'medical-history' | 'visit-history' | 'vaccination';
const ALL_SECTIONS: {
  key: PatientSection;
  label: string;
  permission: Permission;
}[] = [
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
type Props = {
  patient: IPatient;
};
const PatientShow = ({ patient }: Props) => {
  const params = new URLSearchParams(window.location.search);
  const tabFromUrl = params.get('tab');
  const sectionFromUrl = params.get('section');
  const { latestWeight, activeAllergies } = usePage<{
    latestWeight: number | null;
    activeAllergies: string[];
  }>().props;
  const { can } = usePermissions();
  const visibleSections = ALL_SECTIONS.filter((s) => can(s.permission));
  const [activeSection, setActiveSection] = useState<
    PatientSection | undefined
  >(() => {
    const requestedSection =
      sectionFromUrl ??
      (tabFromUrl === 'vaccination' ? 'vaccination' : 'visit-history');
    const section =
      visibleSections.find((s) => s.key === requestedSection) ??
      visibleSections.find((s) => s.key === 'visit-history') ??
      visibleSections[0];
    return section?.key;
  });
  const [isVisitPanelOpen, setVisitPanelOpen] = useState(false);
  const handleSectionChange = (_: SyntheticEvent, section: PatientSection) => {
    setActiveSection(section);
    const url = new URL(window.location.href);
    url.searchParams.set('section', section);
    if (section === 'medical-history') url.searchParams.delete('tab');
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
            {!activeSection ? (
              <Typography sx={{ p: 3, color: 'text.secondary' }}>
                Your role does not include any section of the patient record.
              </Typography>
            ) : activeSection === 'medical-history' ? (
              <Deferred data="medicalHistory" fallback={<TabLoading />}>
                <MedicalHistory patientId={patient.id} />
              </Deferred>
            ) : activeSection === 'vaccination' ? (
              <Deferred
                data={['vaccineCourses', 'vaccineOptions']}
                fallback={<TabLoading />}
              >
                <VaccinationTab patient={patient} />
              </Deferred>
            ) : (
              <VisitHistory
                patient={patient}
                isPanelOpen={isVisitPanelOpen}
                onPanelOpenChange={setVisitPanelOpen}
              />
            )}
          </Box>
        </Stack>
      </Box>
    </Box>
  );
};
export default PatientShow;
