import { Deferred, Head, usePage, router } from '@inertiajs/react';
import { IPatient } from '@/interfaces/IPatient';
import { IPrescription } from '@/interfaces/IPrescription';
import {
  AttachFile,
  Assignment,
  CalendarMonth,
  History,
  LocalPharmacy,
  MedicalServices,
  Medication,
  MonitorHeart,
  Person,
  PlayArrow as Play,
  ReceiptLong,
  Vaccines,
} from '@mui/icons-material';
import BiotechIcon from '@mui/icons-material/Biotech';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import HotelIcon from '@mui/icons-material/Hotel';
import { useState, type ElementType } from 'react';
import { useModal } from '@/components/modal';
import ConsultationIcon from '@/components/icons/consultation';
import PatientInfo from '@/components/patient/patientInfo';
import ConsultationTab from './partials/tab/consultation/index';
import AttachmentsTab from './partials/tab/attachment/index';
import SurveillanceTab from './partials/tab/surveillance/index';
import MedicationOrdersTab from './partials/tab/medication-orders/index';
import MedicationAdministrationTab from './partials/tab/medication-administration/index';
import PrescriptionTab from './partials/tab/prescription';
import DispensingTab from './partials/tab/dispensing/index';
import ParaClinicTab from './partials/tab/para-clinic/index';
import VaccinationTab from '@/pages/patients/partials/tab/vaccination/index';
import BillingTab from './partials/tab/billing/index';
import {
  Box,
  Button,
  CircularProgress,
  Divider,
  Drawer,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import VisitHistory from './partials/visitHistory';
import { IVisit, IVisitWithMetaData } from '@/interfaces/IVisit';
import { useToast } from '@/components/toast';
import { useTranslation } from 'react-i18next';

type Tab =
  | 'consultation'
  | 'medication-orders'
  | 'medication-administration'
  | 'prescription'
  | 'dispensing'
  | 'admission'
  | 'para-clinic'
  | 'vaccination'
  | 'attachment'
  | 'surveillance'
  | 'billing';

type TabDef = {
  key: Tab;
  label: string;
  icon: ElementType;
  requiresIpd?: boolean;
};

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
    key: 'vaccination',
    label: 'patients.show.tabs.vaccination',
    icon: Vaccines,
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

const DRAWER_WIDTH = '380px';

type Props = {
  patient: IPatient;
};

const PatientShow = ({ patient }: Props) => {
  const params = new URLSearchParams(window.location.search);
  const tabFromUrl = params.get('tab');
  const { selectedVisit, allVisits, prescription, latestWeight } = usePage<{
    selectedVisit: IVisitWithMetaData | null;
    allVisits: IVisit[];
    prescription: IPrescription | null;
    latestWeight: number | null;
  }>().props;

  const visibleTabs =
    selectedVisit?.type === 'IPD'
      ? ALL_TABS
      : ALL_TABS.filter((t) => !t.requiresIpd);
  const commonTabs = visibleTabs.filter((tab) => !tab.requiresIpd);
  const ipdTabs = visibleTabs.filter((tab) => tab.requiresIpd);

  const [activeTab, setActiveTab] = useState<Tab>(() => {
    if (tabFromUrl && visibleTabs.some((t) => t.key === tabFromUrl))
      return tabFromUrl as Tab;
    return (visibleTabs[0]?.key as Tab) ?? 'consultation';
  });
  const { openAlert } = useModal();
  const { toast } = useToast();
  const { t } = useTranslation();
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

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);
  };

  const renderTabButton = (tab: TabDef) => {
    const Icon = tab.icon;
    const isActive = activeTab === tab.key;

    return (
      <Button
        key={tab.key}
        size="small"
        disableElevation
        variant={isActive ? 'contained' : 'text'}
        color={tab.requiresIpd ? 'secondary' : 'primary'}
        startIcon={<Icon sx={{ fontSize: 16 }} />}
        onClick={() => handleTabChange(tab.key)}
        aria-pressed={isActive}
        sx={{
          textTransform: 'none',
          borderRadius: 999,
          px: 1.75,
          py: 0.5,
          minHeight: 32,
          fontSize: 13,
          fontWeight: isActive ? 600 : 500,
          color: isActive ? undefined : 'text.secondary',
          '&:hover': {
            bgcolor: isActive ? undefined : 'action.hover',
          },
        }}
      >
        {t(tab.label)}
      </Button>
    );
  };

  const handleVisitSelect = (visitId: number) => {
    setVisitDrawerOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.set('visit', String(visitId));
    router.visit(url.pathname + url.search);
  };

  const handleStartNewVisit = () => {
    setIsStartingVisit(true);
    router.post(
      `/patients/${patient.id}/visits`,
      {},
      {
        onError: () => {
          toast(t('patients.show.unableToStartVisit'), { variant: 'error' });
        },
        onFinish: () => setIsStartingVisit(false),
      },
    );
  };

  const formatVisitDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <Box
      sx={{
        height: '100%',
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
          p: 4,
        }}
      >
        <Box sx={{ mb: 3 }}>
          <PatientInfo patient={patient} latestWeight={latestWeight} />
        </Box>

        {selectedVisit ? (
          <Paper variant="outlined">
            <Box
              sx={{
                px: { xs: 2.5, md: 4 },
                py: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                flexWrap: 'wrap',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Box
                  component="span"
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    bgcolor:
                      selectedVisit.status === 'active'
                        ? 'success.main'
                        : 'text.disabled',
                  }}
                />
                <Typography
                  sx={{
                    fontSize: 13,
                    fontWeight: 600,
                    color:
                      selectedVisit.status === 'active'
                        ? 'success.dark'
                        : 'text.secondary',
                    textTransform: 'capitalize',
                  }}
                >
                  {selectedVisit.status}
                </Typography>
              </Box>
              <Tooltip
                arrow
                title={t(
                  selectedVisit.type === 'IPD'
                    ? 'patients.show.inpatientVisit'
                    : 'patients.show.outpatientVisit',
                )}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    color:
                      selectedVisit.type === 'IPD'
                        ? 'warning.dark'
                        : 'info.dark',
                  }}
                >
                  {selectedVisit.type === 'IPD' ? (
                    <HotelIcon sx={{ fontSize: 18 }} />
                  ) : (
                    <DirectionsWalkIcon sx={{ fontSize: 18 }} />
                  )}
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                    {selectedVisit.type}
                  </Typography>
                </Box>
              </Tooltip>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  color: 'text.secondary',
                }}
              >
                <CalendarMonth sx={{ fontSize: 16 }} />
                <Typography sx={{ fontSize: 13 }}>
                  {t('patients.show.startedOn', {
                    date: formatVisitDate(selectedVisit.created_at),
                  })}
                </Typography>
              </Box>
              {selectedVisit.status !== 'active' && (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    color: 'text.secondary',
                  }}
                >
                  <CalendarMonth sx={{ fontSize: 16 }} />
                  <Typography sx={{ fontSize: 13 }}>
                    {t('patients.show.endedOn', {
                      date: formatVisitDate(
                        selectedVisit.closed_at ?? selectedVisit.updated_at,
                      ),
                    })}
                  </Typography>
                </Box>
              )}
              {selectedVisit.created_by && (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.75,
                    color: 'text.secondary',
                  }}
                >
                  <Person sx={{ fontSize: 16 }} />
                  <Typography sx={{ fontSize: 13 }}>
                    {t('patients.shared.by', {
                      name: selectedVisit.created_by.name,
                    })}
                  </Typography>
                </Box>
              )}
              <Box sx={{ flex: 1 }} />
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
            </Box>
            <Box
              sx={{
                borderTop: 1,
                borderBottom: 1,
                borderColor: 'divider',
                bgcolor: '#f8fafc',
                px: 3,
                py: 1.5,
              }}
            >
              {ipdTabs.length > 0 ? (
                <>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {commonTabs.map(renderTabButton)}
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 1,
                      mt: 1.5,
                      pt: 1.5,
                      borderTop: 1,
                      borderColor: 'divider',
                    }}
                  >
                    <Typography
                      variant="overline"
                      sx={{
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        color: 'text.secondary',
                        lineHeight: 1,
                      }}
                    >
                      {t('patients.show.inpatientTabs')}
                    </Typography>
                    {ipdTabs.map(renderTabButton)}
                  </Box>
                </>
              ) : (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {commonTabs.map(renderTabButton)}
                </Box>
              )}
            </Box>
            <Box sx={{ p: 3, minWidth: 0, overflowX: 'auto' }}>
              <TabContent
                tab={activeTab}
                patientId={patient.id}
                patient={patient}
                selectedVisit={selectedVisit}
                prescription={prescription}
              />
            </Box>
          </Paper>
        ) : (
          <>
            <Paper
              className="no-print"
              variant="outlined"
              sx={{
                mb: 3,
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
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <Typography color="text.secondary">
                {t('patients.show.selectVisit')}
              </Typography>
            </Box>
          </>
        )}
      </Box>

      <Button
        variant="contained"
        aria-label={
          isVisitDrawerOpen
            ? t('patients.show.ariaCloseHistory')
            : t('patients.show.ariaOpenHistory')
        }
        aria-expanded={isVisitDrawerOpen}
        aria-controls="patient-visit-history"
        onClick={() => setVisitDrawerOpen((open) => !open)}
        disableElevation
        sx={{
          minWidth: 0,
          width: 30,
          padding: '15px 0',
          position: 'absolute',
          top: '50%',
          transform: 'translateY(-50%)',
          right: isVisitDrawerOpen ? DRAWER_WIDTH : 0,
          transition: 'right 200ms cubic-bezier(0, 0, 0.2, 1)',
          zIndex: (theme) => theme.zIndex.drawer,
          borderRadius: '12px 0 0 12px',
          border: '1px solid #cbd5e1',
          borderRight: 0,
          '& .visit-history-label': {
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
            fontSize: '0.7rem',
            letterSpacing: '0.05em',
          },
        }}
      >
        <Box component="span" className="visit-history-label">
          {t('patients.show.visitHistory')}
        </Box>
      </Button>

      <Drawer
        anchor="right"
        open={isVisitDrawerOpen}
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
          <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
            <VisitHistory
              allVisits={allVisits}
              selectedVisit={selectedVisit}
              onVisitSelect={handleVisitSelect}
              onAdmit={handleAdmit}
              onClose={handleClose}
            />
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
          <ParaClinicTab patientId={patientId} selectedVisitId={selectedVisit?.id ?? null} />
        </Deferred>
      );
    case 'attachment':
      return (
        <Deferred data="attachments" fallback={<TabLoading />}>
          <AttachmentsTab patientId={patientId} selectedVisit={selectedVisit} />
        </Deferred>
      );
    case 'vaccination':
      return (
        <Deferred
          data={[
            'vaccinations',
            'vaccines',
            'vaccineCard',
            'vaccinationAlerts',
          ]}
          fallback={<TabLoading />}
        >
          <VaccinationTab patient={patient} />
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
