import { Deferred, Head, usePage, router } from '@inertiajs/react';
import {
  IPatient,
  IPrescription,
  IVisit,
  IVisitWithMetaData,
} from '@/interfaces';
import { usePermissions } from '@/hooks/use-permissions';
import type { Permission } from '@/types';
import {
  AttachFile,
  Assignment,
  History,
  LocalPharmacy,
  MedicalInformation,
  MedicalServices,
  Medication,
  MonitorHeart,
  PlayArrow,
  ReceiptLong,
  Vaccines,
  ViewSidebarOutlined,
} from '@mui/icons-material';
import BiotechIcon from '@mui/icons-material/Biotech';
import { useState, type ElementType, type SyntheticEvent } from 'react';
import { useModal } from '@/components/ui/modal';
import ConsultationIcon from '@/components/common/icons/consultation';
import PatientInfo from '@/components/common/patient-info';
import ConsultationTab from './partials/tabs/visit-history/partials/tabs/consultation/index';
import AttachmentsTab from './partials/tabs/visit-history/partials/tabs/attachment/index';
import SurveillanceTab from './partials/tabs/visit-history/partials/tabs/surveillance/index';
import MedicationOrdersTab from './partials/tabs/visit-history/partials/tabs/medication-orders/index';
import MedicationAdministrationTab from './partials/tabs/visit-history/partials/tabs/medication-administration/index';
import PrescriptionTab from './partials/tabs/visit-history/partials/tabs/prescription';
import DispensingTab from './partials/tabs/visit-history/partials/tabs/dispensing/index';
import ParaClinicTab from './partials/tabs/visit-history/partials/tabs/para-clinic/index';
import VaccinationTab from '@/pages/patients/partials/tabs/vaccination/index';
import BillingTab from './partials/tabs/visit-history/partials/tabs/billing/index';
import {
  Box,
  Button,
  CircularProgress,
  Divider,
  Drawer,
  Paper,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import VisitHistory from './partials/visit-history';
import VisitSummary from './partials/visit-summary';
import { useToast } from '@/components/ui/toast';
import MedicalHistory from '@/pages/patients/partials/tabs/medical-history';
type Tab =
  | 'consultation'
  | 'medication-orders'
  | 'medication-administration'
  | 'prescription'
  | 'dispensing'
  | 'admission'
  | 'para-clinic'
  | 'attachment'
  | 'surveillance'
  | 'billing';
type TabDef = {
  key: Tab;
  label: string;
  icon: ElementType;
  permission: Permission;
  requiresIpd?: boolean;
};
type PatientSection = 'medical-history' | 'visit-history' | 'vaccination';
const ALL_TABS: TabDef[] = [
  {
    key: 'consultation',
    permission: 'view_consultation',
    label: 'Consultation',
    icon: ConsultationIcon,
  },
  {
    key: 'prescription',
    permission: 'view_prescription',
    label: 'Prescription',
    icon: Assignment,
  },
  {
    key: 'dispensing',
    permission: 'view_dispensing',
    label: 'Dispensing',
    icon: LocalPharmacy,
  },
  {
    key: 'para-clinic',
    permission: 'view_para_clinic_request',
    label: 'Para Clinic',
    icon: BiotechIcon,
  },
  {
    key: 'attachment',
    permission: 'view_attachment',
    label: 'Attachment',
    icon: AttachFile,
  },
  {
    key: 'billing',
    permission: 'view_billing',
    label: 'Billing',
    icon: ReceiptLong,
  },
  {
    key: 'medication-orders',
    permission: 'view_medication_order',
    label: 'Medication Orders',
    icon: Medication,
    requiresIpd: true,
  },
  {
    key: 'medication-administration',
    permission: 'view_medication_order',
    label: 'Medication Administration',
    icon: MedicalServices,
    requiresIpd: true,
  },
  {
    key: 'surveillance',
    permission: 'view_surveillance',
    label: 'Surveillance',
    icon: MonitorHeart,
    requiresIpd: true,
  },
];
const ALL_SECTIONS: {
  key: PatientSection;
  label: string;
  icon: ElementType;
  permission: Permission;
}[] = [
  {
    key: 'medical-history',
    label: 'Medical History',
    icon: MedicalInformation,
    permission: 'view_medical_history',
  },
  {
    key: 'visit-history',
    label: 'Visit History',
    icon: History,
    permission: 'view_visit',
  },
  {
    key: 'vaccination',
    label: 'Vaccination',
    icon: Vaccines,
    permission: 'view_vaccination',
  },
];
const VISIT_HISTORY_WIDTH = 'clamp(252px, 24%, 315px)';
type Props = {
  patient: IPatient;
};
const PatientShow = ({ patient }: Props) => {
  const params = new URLSearchParams(window.location.search);
  const tabFromUrl = params.get('tab');
  const sectionFromUrl = params.get('section');
  const {
    selectedVisit,
    allVisits,
    prescription,
    latestWeight,
    activeAllergies,
  } = usePage<{
    selectedVisit: IVisitWithMetaData | null;
    allVisits: IVisit[];
    prescription: IPrescription | null;
    latestWeight: number | null;
    activeAllergies: string[];
  }>().props;
  const { can } = usePermissions();
  const canCreateVisit = can('create_visit');
  const visibleSections = ALL_SECTIONS.filter((s) => can(s.permission));
  const visibleTabs = ALL_TABS.filter(
    (t) =>
      can(t.permission) && (!t.requiresIpd || selectedVisit?.type === 'IPD'),
  );
  const [activeTab, setActiveTab] = useState<Tab | undefined>(() => {
    if (tabFromUrl && visibleTabs.some((t) => t.key === tabFromUrl))
      return tabFromUrl as Tab;
    return visibleTabs[0]?.key;
  });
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
  const { openAlert } = useModal();
  const { toast } = useToast();
  const [isVisitPanelOpen, setVisitPanelOpen] = useState(true);
  const [isVisitDrawerOpen, setVisitDrawerOpen] = useState(false);
  const [isStartingVisit, setIsStartingVisit] = useState(false);
  const hasActiveVisit = allVisits.some((v) => v.status === 'active');
  const handleAdmit = (visitId: number) => {
    openAlert({
      message: 'Admit this visit?',
      description: 'The patient will be admitted for inpatient care.',
      variant: 'info',
      confirmLabel: 'Admit',
      onConfirm: () => router.patch(`/visits/${visitId}/admit`),
    });
  };
  const handleClose = (visitId: number) => {
    openAlert({
      message: 'Close this visit?',
      description: 'The visit will be marked as closed.',
      variant: 'warning',
      confirmLabel: 'Close',
      onConfirm: () =>
        router.patch(
          `/visits/${visitId}/close`,
          {},
          {
            onError: (errors) => {
              const message = Object.values(errors)[0];
              toast(
                typeof message === 'string'
                  ? message
                  : 'Unable to close this visit.',
                { variant: 'error' },
              );
            },
          },
        ),
    });
  };
  const handleTabChange = (_: SyntheticEvent, tab: Tab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);
  };
  const handleSectionChange = (_: SyntheticEvent, section: PatientSection) => {
    setActiveSection(section);
    setVisitDrawerOpen(false);
    if (section === 'medical-history') setActiveTab(visibleTabs[0]?.key);
    const url = new URL(window.location.href);
    url.searchParams.set('section', section);
    window.history.replaceState({}, '', url);
  };
  const handleVisitSelect = (visitId: number) => {
    setVisitDrawerOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set('visit', String(visitId));
    router.visit(url.pathname + url.search);
  };
  const startNewVisit = () => {
    setIsStartingVisit(true);
    router.post(
      `/patients/${patient.id}/visits`,
      {},
      {
        onSuccess: () => setVisitDrawerOpen(false),
        onError: () => {
          toast('Unable to start a new visit.', { variant: 'error' });
        },
        onFinish: () => setIsStartingVisit(false),
      },
    );
  };
  const handleStartNewVisit = () => {
    if (hasActiveVisit || isStartingVisit) return;
    openAlert({
      message: 'Start a new visit?',
      description: `This will start a new outpatient visit (OPD) for ${patient.khmer_first_name} ${patient.khmer_last_name}`,
      variant: 'info',
      confirmLabel: 'Start New Visit',
      onConfirm: startNewVisit,
    });
  };
  const visitHistory = (
    <>
      {canCreateVisit && (
        <Button
          fullWidth
          variant="contained"
          startIcon={<PlayArrow />}
          onClick={handleStartNewVisit}
          disabled={hasActiveVisit || isStartingVisit}
        >
          Start New Visit
        </Button>
      )}
      <VisitHistory
        allVisits={allVisits}
        selectedVisit={selectedVisit}
        onVisitSelect={handleVisitSelect}
        onAdmit={handleAdmit}
        onClose={handleClose}
      />
    </>
  );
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
            {visibleSections.map(({ key, label, icon: Icon }) => (
              <Tab
                key={key}
                id={`patient-${key}-tab`}
                value={key}
                aria-controls="patient-detail-panel"
                label={label}
                icon={<Icon sx={{ fontSize: 18 }} />}
                iconPosition="start"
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
            ) : selectedVisit ? (
              <Paper
                sx={{
                  display: 'flex',
                  height: '100%',
                  minHeight: 320,
                  overflow: 'hidden',
                  borderColor: '#cfd8df',
                  borderRadius: 3,
                  boxShadow: 'none',
                  bgcolor: '#fff',
                }}
              >
                <Box
                  component="aside"
                  id="visit-history-panel"
                  aria-label="Visit History"
                  aria-hidden={!isVisitPanelOpen}
                  inert={!isVisitPanelOpen}
                  sx={{
                    display: { xs: 'none', md: 'flex' },
                    width: isVisitPanelOpen ? VISIT_HISTORY_WIDTH : 0,
                    flex: '0 0 auto',
                    flexDirection: 'column',
                    contain: 'size',
                    overflow: 'hidden',
                    borderRight: isVisitPanelOpen ? 1 : 0,
                    borderColor: '#d9e1e8',
                    bgcolor: '#fbfdfd',
                  }}
                >
                  <Box
                    sx={{
                      p: 1.75,
                      minWidth: VISIT_HISTORY_WIDTH,
                      display: 'flex',
                      flexDirection: 'column',
                      flex: 1,
                      minHeight: 0,
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <Typography sx={{ fontSize: 18, fontWeight: 650 }}>
                        Visits
                      </Typography>
                      <Tooltip title="Collapse visit history">
                        <Button
                          aria-label="Collapse visit history"
                          aria-expanded={isVisitPanelOpen}
                          aria-controls="visit-history-panel"
                          onClick={() => setVisitPanelOpen(false)}
                          sx={{
                            minWidth: 34,
                            px: 0.5,
                            color: 'text.secondary',
                            borderRadius: 1.5,
                          }}
                        >
                          <ViewSidebarOutlined sx={{ fontSize: 19 }} />
                        </Button>
                      </Tooltip>
                    </Box>
                    {visitHistory}
                  </Box>
                </Box>
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Box
                    sx={{
                      px: { xs: 1.5, md: 2.5 },
                      py: 1.5,
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1.5,
                      borderBottom: 1,
                      borderColor: '#d9e1e8',
                    }}
                  >
                    <Stack
                      direction="row"
                      sx={{ minWidth: 0, alignItems: 'center', gap: 1.5 }}
                    >
                      {!isVisitPanelOpen && (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<History />}
                          aria-expanded={isVisitPanelOpen}
                          aria-controls="visit-history-panel"
                          onClick={() => setVisitPanelOpen(true)}
                          sx={{
                            display: { xs: 'none', md: 'inline-flex' },
                            flexShrink: 0,
                          }}
                        >
                          Visit History
                        </Button>
                      )}
                      <VisitSummary visit={selectedVisit} />
                    </Stack>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                        flexWrap: 'wrap',
                        width: { xs: '100%', md: 'auto' },
                      }}
                    >
                      <Button
                        sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                        size="small"
                        variant="outlined"
                        startIcon={<History />}
                        onClick={() => setVisitDrawerOpen(true)}
                      >
                        Visit History
                      </Button>
                      {canCreateVisit && !hasActiveVisit && (
                        <Button
                          sx={{
                            display: {
                              xs: 'inline-flex',
                              md: isVisitPanelOpen ? 'none' : 'inline-flex',
                            },
                          }}
                          variant="contained"
                          size="small"
                          startIcon={<PlayArrow />}
                          onClick={handleStartNewVisit}
                          disabled={isStartingVisit}
                        >
                          Start New Visit
                        </Button>
                      )}
                    </Box>
                  </Box>
                  <Tabs
                    aria-label="Visit History"
                    value={activeTab ?? false}
                    onChange={handleTabChange}
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{ pt: 1, px: 1.5, flexShrink: 0 }}
                  >
                    {visibleTabs.map(
                      ({ key, label, icon: Icon, requiresIpd }, index) => {
                        const startsIpdGroup =
                          requiresIpd && !visibleTabs[index - 1]?.requiresIpd;
                        return (
                          <Tab
                            key={key}
                            id={`visit-${key}-tab`}
                            aria-controls="visit-tab-panel"
                            value={key}
                            label={label}
                            icon={<Icon sx={{ fontSize: 18 }} />}
                            iconPosition="start"
                            sx={startsIpdGroup ? { ml: 1.5 } : undefined}
                          />
                        );
                      },
                    )}
                  </Tabs>
                  <Box
                    role="tabpanel"
                    id="visit-tab-panel"
                    aria-labelledby={`visit-${activeTab}-tab`}
                    sx={{
                      p: { xs: 2, md: 3 },
                      minWidth: 0,
                      minHeight: 0,
                      overflow: 'auto',
                      scrollbarGutter: 'stable',
                      flex: 1,
                    }}
                  >
                    {activeTab ? (
                      <TabContent
                        tab={activeTab}
                        patientId={patient.id}
                        patient={patient}
                        selectedVisit={selectedVisit}
                        prescription={prescription}
                      />
                    ) : (
                      <Typography color="text.secondary">
                        Your role does not include any part of this visit.
                      </Typography>
                    )}
                  </Box>
                </Box>
              </Paper>
            ) : (
              <Paper
                className="no-print"
                variant="outlined"
                sx={{
                  px: 4,
                  py: 2.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
                  No visits yet
                </Typography>
                {canCreateVisit && !hasActiveVisit && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<PlayArrow />}
                    onClick={handleStartNewVisit}
                    disabled={isStartingVisit}
                  >
                    Start New Visit
                  </Button>
                )}
              </Paper>
            )}
          </Box>
        </Stack>
      </Box>

      <Drawer
        anchor="right"
        open={isVisitDrawerOpen}
        transitionDuration={0}
        onClose={() => setVisitDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: 380,
            },
          },
        }}
      >
        <Box sx={{ display: 'flex', height: '100%', flexDirection: 'column' }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <History />
            <Typography variant="h6" sx={{ textAlign: 'center', py: 1 }}>
              Visit History
            </Typography>
          </Box>
          <Divider />
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              flex: 1,
              minHeight: 0,
              p: 2,
            }}
          >
            {visitHistory}
          </Box>
        </Box>
      </Drawer>
    </Box>
  );
};
const TabLoading = () => (
  <Box
    sx={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      py: 8,
    }}
  >
    <CircularProgress size={28} />
  </Box>
);
const TabContent = ({
  tab,
  patientId,
  patient,
  selectedVisit,
  prescription,
}: {
  tab: Tab;
  patientId: number;
  patient: IPatient;
  selectedVisit: IVisitWithMetaData | null;
  prescription: IPrescription | null;
}) => {
  switch (tab) {
    case 'consultation':
      return (
        <Deferred data="consultations" fallback={<TabLoading />}>
          <ConsultationTab
            patientId={patientId}
            visitId={selectedVisit?.id ?? null}
          />
        </Deferred>
      );
    case 'medication-orders':
      return (
        <Deferred
          data={['medicationOrders', 'activeVisits', 'medicines']}
          fallback={<TabLoading />}
        >
          <MedicationOrdersTab
            patientId={patientId}
            visitId={selectedVisit?.id ?? 0}
          />
        </Deferred>
      );
    case 'medication-administration':
      return (
        <Deferred data="medicationOrders" fallback={<TabLoading />}>
          <MedicationAdministrationTab visitId={selectedVisit?.id ?? 0} />
        </Deferred>
      );
    case 'prescription':
      return (
        <Deferred
          data={['prescription', 'medicines', 'units']}
          fallback={<TabLoading />}
        >
          <PrescriptionTab
            patient={patient}
            selectedVisit={selectedVisit}
            prescription={prescription}
          />
        </Deferred>
      );
    case 'dispensing':
      return (
        <Deferred data={['dispensings', 'medicines']} fallback={<TabLoading />}>
          <DispensingTab
            patientId={patientId}
            visitId={selectedVisit?.id ?? null}
          />
        </Deferred>
      );
    case 'para-clinic':
      return (
        <Deferred data="paraClinicRequests" fallback={<TabLoading />}>
          <ParaClinicTab
            patientId={patientId}
            selectedVisitId={selectedVisit?.id ?? null}
          />
        </Deferred>
      );
    case 'attachment':
      return (
        <Deferred data="attachments" fallback={<TabLoading />}>
          <AttachmentsTab patientId={patientId} selectedVisit={selectedVisit} />
        </Deferred>
      );
    case 'surveillance':
      return (
        <Deferred data="surveillance" fallback={<TabLoading />}>
          <SurveillanceTab
            patientId={patientId}
            visitId={selectedVisit?.id ?? null}
          />
        </Deferred>
      );
    case 'billing':
      return (
        <Deferred data="billing" fallback={<TabLoading />}>
          <BillingTab visitId={selectedVisit?.id ?? 0} />
        </Deferred>
      );
  }
};
export default PatientShow;
