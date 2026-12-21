import { Deferred, Head, usePage, router } from '@inertiajs/react';
import { IPatient } from '@/interfaces/IPatient';
import { IPrescription } from '@/interfaces/IPrescription';
import {
  AttachFile,
  Assignment,
  History,
  LocalPharmacy,
  MedicalServices,
  Medication,
  MonitorHeart,
  PlayArrow as Play,
  ReceiptLong,
  ViewSidebarOutlined,
} from '@mui/icons-material';
import BiotechIcon from '@mui/icons-material/Biotech';
import { useState, type ElementType, type SyntheticEvent } from 'react';
import { useModal } from '@/components/modal';
import ConsultationIcon from '@/components/icons/consultation';
import PatientInfo from '@/components/patient/patientInfo';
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
import VisitHistory from './partials/visitHistory';
import VisitSummary from './partials/visitSummary';
import { IVisit, IVisitWithMetaData } from '@/interfaces/IVisit';
import { useToast } from '@/components/toast';
import { useTranslation } from 'react-i18next';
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
  requiresIpd?: boolean;
};

type PatientSection = 'medical-history' | 'visit-history' | 'vaccination';

const ALL_TABS: TabDef[] = [
  {
    key: 'consultation',
    label: 'patients.show.tabs.consultation',
    icon: ConsultationIcon,
  },
  {
    key: 'prescription',
    label: 'patients.show.tabs.prescription',
    icon: Assignment,
  },
  {
    key: 'dispensing',
    label: 'patients.show.tabs.dispensing',
    icon: LocalPharmacy,
  },
  {
    key: 'para-clinic',
    label: 'patients.show.tabs.paraClinic',
    icon: BiotechIcon,
  },
  {
    key: 'attachment',
    label: 'patients.show.tabs.attachment',
    icon: AttachFile,
  },
  {
    key: 'billing',
    label: 'patients.show.tabs.billing',
    icon: ReceiptLong,
  },
  {
    key: 'medication-orders',
    label: 'patients.show.tabs.medicationOrders',
    icon: Medication,
    requiresIpd: true,
  },
  {
    key: 'medication-administration',
    label: 'patients.show.tabs.medicationAdministration',
    icon: MedicalServices,
    requiresIpd: true,
  },
  {
    key: 'surveillance',
    label: 'patients.show.tabs.surveillance',
    icon: MonitorHeart,
    requiresIpd: true,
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
  const { selectedVisit, allVisits, prescription, latestWeight, activeAllergies } = usePage<{
    selectedVisit: IVisitWithMetaData | null;
    allVisits: IVisit[];
    prescription: IPrescription | null;
    latestWeight: number | null;
    activeAllergies: string[];
  }>().props;

  const visibleTabs =
    selectedVisit?.type === 'IPD'
      ? ALL_TABS
      : ALL_TABS.filter((t) => !t.requiresIpd);
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    if (tabFromUrl && visibleTabs.some((t) => t.key === tabFromUrl))
      return tabFromUrl as Tab;
    return (visibleTabs[0]?.key as Tab) ?? 'consultation';
  });
  const [activeSection, setActiveSection] = useState<PatientSection>(() => {
    if (
      sectionFromUrl === 'medical-history' ||
      sectionFromUrl === 'visit-history' ||
      sectionFromUrl === 'vaccination'
    ) {
      return sectionFromUrl;
    }
    return tabFromUrl === 'vaccination' ? 'vaccination' : 'visit-history';
  });
  const { openAlert } = useModal();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isVisitPanelOpen, setVisitPanelOpen] = useState(true);
  const [isVisitDrawerOpen, setVisitDrawerOpen] = useState(false);
  const [isStartingVisit, setIsStartingVisit] = useState(false);

  const hasActiveVisit = allVisits.some((v) => v.status === 'active');

  const handleAdmit = (visitId: number) => {
    openAlert({
      message: t('patients.show.admitTitle'),
      description: t('patients.show.admitDescription'),
      variant: 'info',
      confirmLabel: t('patients.show.admit'),
      onConfirm: () => router.patch(`/visits/${visitId}/admit`),
    });
  };

  const handleClose = (visitId: number) => {
    openAlert({
      message: t('patients.show.closeVisitTitle'),
      description: t('patients.show.closeVisitDescription'),
      variant: 'warning',
      confirmLabel: t('common.close'),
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
                  : t('patients.show.unableToCloseVisit'),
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

  const handleSectionChange = (
    _: SyntheticEvent,
    section: PatientSection,
  ) => {
    setActiveSection(section);
    setVisitDrawerOpen(false);
    if (section === 'medical-history') setActiveTab('consultation');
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
          toast(t('patients.show.unableToStartVisit'), { variant: 'error' });
        },
        onFinish: () => setIsStartingVisit(false),
      },
    );
  };

  const handleStartNewVisit = () => {
    if (hasActiveVisit || isStartingVisit) return;

    openAlert({
      message: t('patients.show.startVisitTitle'),
      description: t('patients.show.startVisitDescription', {
        name: `${patient.khmer_first_name} ${patient.khmer_last_name}`,
      }),
      variant: 'info',
      confirmLabel: t('patients.show.startNewVisit'),
      onConfirm: startNewVisit,
    });
  };

  const visitHistory = (
    <>
      <Button
        fullWidth
        variant="contained"
        startIcon={<Play sx={{ fontSize: 16 }} />}
        onClick={handleStartNewVisit}
        disabled={hasActiveVisit || isStartingVisit}
        sx={{
          flexShrink: 0,
          mb: 0.75,
          bgcolor: '#006963',
          '&:hover': { bgcolor: '#005650' },
        }}
      >
        {t('patients.show.startNewVisit')}
      </Button>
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
      <Head
        title={t('patients.show.title', {
          khmer_first_name: patient.khmer_first_name,
          khmer_last_name: patient.khmer_last_name,
        })}
      />

      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          p: 3,
        }}
      >
        <Box sx={{ mb: 3 }}>
          <PatientInfo
            patient={patient}
            latestWeight={latestWeight}
            activeAllergies={activeAllergies}
          />
        </Box>

        <Stack
          sx={{
            border: 1,
            borderColor: '#D1D5DB',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <Tabs
            value={activeSection}
            onChange={handleSectionChange}
            sx={{ borderBottom: 1, borderColor: '#D1D5DB' }}
          >
            <Tab
              id="patient-medical-history-tab"
              value="medical-history"
              iconPosition="start"
              label={t('patients.show.medicalHistory')}
            />
            <Tab
              id="patient-visit-history-tab"
              value="visit-history"
              iconPosition="start"
              label={t('patients.show.visitHistory')}
            />
            <Tab
              id="patient-vaccination-tab"
              value="vaccination"
              iconPosition="start"
              label={t('patients.show.tabs.vaccination')}
            />
          </Tabs>

          <Box
            role="tabpanel"
            id="patient-detail-panel"
            aria-labelledby={`patient-${activeSection}-tab`}
            sx={{ minWidth: 0 }}
          >
            {activeSection === 'medical-history' ? (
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
                  minHeight: 620,
                  overflow: 'hidden',
                  borderColor: '#cfd8df',
                  borderRadius: '11px',
                  boxShadow: 'none',
                  bgcolor: '#fff',
                  '@media (max-width:900px)': { minHeight: 560 },
                }}
              >
                <Box
                  component="aside"
                  id="visit-history-panel"
                  aria-label={t('patients.show.visitHistory')}
                  aria-hidden={!isVisitPanelOpen}
                  inert={!isVisitPanelOpen}
                  sx={{
                    display: { xs: 'none', md: 'flex' },
                    width: isVisitPanelOpen ? VISIT_HISTORY_WIDTH : 0,
                    flex: '0 0 auto',
                    flexDirection: 'column',
                    // Let the visit details determine the panel height.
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
                      maxHeight: '100dvh',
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
                        {t('patients.show.visits')}
                      </Typography>
                      <Tooltip title={t('patients.show.collapseVisitHistory')}>
                        <Button
                          aria-label={t('patients.show.collapseVisitHistory')}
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
                        <Tooltip title={t('patients.show.visitHistory')}>
                          <Button
                            aria-label={t('patients.show.visitHistory')}
                            aria-expanded={isVisitPanelOpen}
                            aria-controls="visit-history-panel"
                            onClick={() => setVisitPanelOpen(true)}
                            sx={{
                              display: { xs: 'none', md: 'inline-flex' },
                              minWidth: 36,
                              height: 36,
                              p: 0,
                              flexShrink: 0,
                              borderRadius: '9px',
                              color: '#006963',
                              bgcolor: '#edf7f5',
                              '&:hover': { bgcolor: '#dcefeb' },
                            }}
                          >
                            <ViewSidebarOutlined sx={{ fontSize: 20 }} />
                          </Button>
                        </Tooltip>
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
                        onClick={() => setVisitDrawerOpen(true)}
                      >
                        {t('patients.show.visitHistory')}
                      </Button>
                      {!hasActiveVisit && (
                        <Button
                          sx={{
                            display: {
                              xs: 'inline-flex',
                              md: isVisitPanelOpen ? 'none' : 'inline-flex',
                            },
                          }}
                          variant="contained"
                          size="small"
                          startIcon={<Play sx={{ fontSize: 16 }} />}
                          onClick={handleStartNewVisit}
                          disabled={isStartingVisit}
                        >
                          {t('patients.show.startNewVisit')}
                        </Button>
                      )}
                    </Box>
                  </Box>
                  <Tabs
                    aria-label={t('patients.show.visitHistory')}
                    value={activeTab}
                    onChange={handleTabChange}
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{
                      minHeight: 40,
                      borderBottom: 1,
                      borderColor: '#d9e1e8',
                      bgcolor: '#f6faf9',
                      '& .MuiTabs-indicator': { bgcolor: '#006963' },
                      '& .MuiTab-root': {
                        minHeight: 40,
                        minWidth: 'auto',
                        px: 1.5,
                        py: 0.75,
                        textTransform: 'none',
                        color: '#49586b',
                        '&:hover': { bgcolor: '#eff5f5' },
                        '&.Mui-selected': { color: '#006963', fontWeight: 600 },
                      },
                    }}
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
                            label={t(label)}
                            icon={<Icon sx={{ fontSize: 18 }} />}
                            iconPosition="start"
                            sx={
                              startsIpdGroup
                                ? { borderLeft: 1, borderColor: '#d9e1e8' }
                                : undefined
                            }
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
                      overflowX: 'auto',
                      flex: 1,
                    }}
                  >
                    <TabContent
                      tab={activeTab}
                      patientId={patient.id}
                      patient={patient}
                      selectedVisit={selectedVisit}
                      prescription={prescription}
                    />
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
                  {t('patients.show.noVisits')}
                </Typography>
                {!hasActiveVisit && (
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Play sx={{ fontSize: 16 }} />}
                    onClick={handleStartNewVisit}
                    disabled={isStartingVisit}
                  >
                    {t('patients.show.startNewVisit')}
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
              {t('patients.show.visitHistory')}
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
