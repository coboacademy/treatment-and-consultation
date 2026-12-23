import { Deferred, router, usePage } from '@inertiajs/react';
import type {
  IPatient,
  IPrescription,
  IVisit,
  IVisitWithMetaData,
} from '@/interfaces';
import type { Permission } from '@/types';
import { usePermissions } from '@/hooks/use-permissions';
import {
  Assignment,
  AttachFile,
  Biotech,
  History,
  LocalPharmacy,
  MedicalServices,
  Medication,
  MonitorHeart,
  PlayArrow,
  ReceiptLong,
  ViewSidebarOutlined,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  Paper,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState, type ElementType, type SyntheticEvent } from 'react';
import ConsultationIcon from '@/components/common/icons/consultation';
import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import TabLoading from '@/pages/patients/partials/tab-loading';
import AttachmentsTab from './partials/tabs/attachment';
import BillingTab from './partials/tabs/billing';
import ConsultationTab from './partials/tabs/consultation';
import DispensingTab from './partials/tabs/dispensing';
import MedicationAdministrationTab from './partials/tabs/medication-administration';
import MedicationOrdersTab from './partials/tabs/medication-orders';
import ParaClinicTab from './partials/tabs/para-clinic';
import PrescriptionTab from './partials/tabs/prescription';
import SurveillanceTab from './partials/tabs/surveillance';
import VisitList from './partials/visit-list';
import VisitSummary from './partials/visit-summary';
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
    icon: Biotech,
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
const VISIT_HISTORY_WIDTH = 'clamp(252px, 24%, 315px)';
type Props = {
  patient: IPatient;
  isPanelOpen: boolean;
  onPanelOpenChange: (isOpen: boolean) => void;
};
const VisitHistory = ({ patient, isPanelOpen, onPanelOpenChange }: Props) => {
  const { selectedVisit, allVisits, prescription } = usePage<{
    selectedVisit: IVisitWithMetaData | null;
    allVisits: IVisit[];
    prescription: IPrescription | null;
  }>().props;
  const { can } = usePermissions();
  const canCreateVisit = can('create_visit');
  const visibleTabs = ALL_TABS.filter(
    (t) =>
      can(t.permission) && (!t.requiresIpd || selectedVisit?.type === 'IPD'),
  );
  const [requestedTab, setRequestedTab] = useState(() =>
    new URLSearchParams(window.location.search).get('tab'),
  );
  // The requested tab may not exist on this visit, e.g. an IPD tab on an OPD visit.
  const activeTab = (
    visibleTabs.find((t) => t.key === requestedTab) ?? visibleTabs[0]
  )?.key;
  const { openAlert } = useModal();
  const { toast } = useToast();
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
    setRequestedTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);
  };
  const handleVisitSelect = (visitId: number) => {
    const url = new URL(window.location.href);
    url.searchParams.set('visit', String(visitId));
    // Keep the visit history open while switching visits.
    router.visit(url.pathname + url.search, { preserveState: true });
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
  const visitList = (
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
      <VisitList
        allVisits={allVisits}
        selectedVisit={selectedVisit}
        onVisitSelect={handleVisitSelect}
        onAdmit={handleAdmit}
        onClose={handleClose}
      />
    </>
  );

  if (!selectedVisit) {
    return (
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
    );
  }

  return (
    <>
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
          aria-hidden={!isPanelOpen}
          inert={!isPanelOpen}
          sx={{
            display: { xs: 'none', md: 'flex' },
            width: isPanelOpen ? VISIT_HISTORY_WIDTH : 0,
            flex: '0 0 auto',
            flexDirection: 'column',
            contain: 'size',
            overflow: 'hidden',
            borderRight: isPanelOpen ? 1 : 0,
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
                <IconButton
                  aria-label="Collapse visit history"
                  aria-expanded={isPanelOpen}
                  aria-controls="visit-history-panel"
                  onClick={() => onPanelOpenChange(false)}
                >
                  <ViewSidebarOutlined sx={{ fontSize: 19 }} />
                </IconButton>
              </Tooltip>
            </Box>
            {visitList}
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
              {!isPanelOpen && (
                <Tooltip title="Show visit history">
                  <IconButton
                    aria-label="Show visit history"
                    aria-expanded={isPanelOpen}
                    aria-controls="visit-history-panel"
                    onClick={() => onPanelOpenChange(true)}
                    sx={{ display: { xs: 'none', md: 'inline-flex' } }}
                  >
                    <ViewSidebarOutlined sx={{ fontSize: 19 }} />
                  </IconButton>
                </Tooltip>
              )}
              <Tooltip title="Show visit history">
                <IconButton
                  aria-label="Show visit history"
                  aria-haspopup="dialog"
                  onClick={() => setVisitDrawerOpen(true)}
                  sx={{ display: { xs: 'inline-flex', md: 'none' } }}
                >
                  <ViewSidebarOutlined sx={{ fontSize: 19 }} />
                </IconButton>
              </Tooltip>
              <Divider
                orientation="vertical"
                flexItem
                sx={{
                  display: {
                    xs: 'block',
                    md: isPanelOpen ? 'none' : 'block',
                  },
                }}
              />
              <VisitSummary visit={selectedVisit} />
            </Stack>
            {canCreateVisit && !hasActiveVisit && (
              <Button
                sx={{
                  display: {
                    xs: 'inline-flex',
                    md: isPanelOpen ? 'none' : 'inline-flex',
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
                key={selectedVisit.id}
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
            {visitList}
          </Box>
        </Box>
      </Drawer>
    </>
  );
};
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
export default VisitHistory;
