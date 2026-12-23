import { Deferred, usePage } from '@inertiajs/react';
import {
  Assignment,
  AttachFile,
  Biotech,
  LocalPharmacy,
  MedicalServices,
  Medication,
  MonitorHeart,
  ReceiptLong,
} from '@mui/icons-material';
import { Box, Tab, Tabs, Typography } from '@mui/material';
import { useState, type ElementType, type SyntheticEvent } from 'react';

import ConsultationIcon from '@/components/common/icons/consultation';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPatient, IPrescription, IVisitWithMetaData } from '@/interfaces';
import TabLoading from '@/pages/patients/partials/tab-loading';
import type { Permission } from '@/types';
import AttachmentsTab from './tabs/attachment';
import BillingTab from './tabs/billing';
import ConsultationTab from './tabs/consultation';
import DispensingTab from './tabs/dispensing';
import MedicationAdministrationTab from './tabs/medication-administration';
import MedicationOrdersTab from './tabs/medication-orders';
import ParaClinicTab from './tabs/para-clinic';
import PrescriptionTab from './tabs/prescription';
import SurveillanceTab from './tabs/surveillance';

type VisitTab =
  | 'consultation'
  | 'medication-orders'
  | 'medication-administration'
  | 'prescription'
  | 'dispensing'
  | 'para-clinic'
  | 'attachment'
  | 'surveillance'
  | 'billing';

type VisitTabDefinition = {
  key: VisitTab;
  label: string;
  icon: ElementType;
  permission: Permission;
  requiresIpd?: boolean;
};

type Props = {
  patient: IPatient;
  visit: IVisitWithMetaData;
};

type VisitTabContentProps = Props & {
  tab: VisitTab;
  prescription: IPrescription | null;
};

const VISIT_TABS: VisitTabDefinition[] = [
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

const VisitTabContent = ({
  tab,
  patient,
  visit,
  prescription,
}: VisitTabContentProps) => {
  switch (tab) {
    case 'consultation':
      return (
        <Deferred data="consultations" fallback={<TabLoading />}>
          <ConsultationTab patientId={patient.id} visitId={visit.id} />
        </Deferred>
      );
    case 'medication-orders':
      return (
        <Deferred
          data={['medicationOrders', 'activeVisits', 'medicines']}
          fallback={<TabLoading />}
        >
          <MedicationOrdersTab patientId={patient.id} visitId={visit.id} />
        </Deferred>
      );
    case 'medication-administration':
      return (
        <Deferred data="medicationOrders" fallback={<TabLoading />}>
          <MedicationAdministrationTab visitId={visit.id} />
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
            selectedVisit={visit}
            prescription={prescription}
          />
        </Deferred>
      );
    case 'dispensing':
      return (
        <Deferred data={['dispensings', 'medicines']} fallback={<TabLoading />}>
          <DispensingTab patientId={patient.id} visitId={visit.id} />
        </Deferred>
      );
    case 'para-clinic':
      return (
        <Deferred data="paraClinicRequests" fallback={<TabLoading />}>
          <ParaClinicTab patientId={patient.id} selectedVisitId={visit.id} />
        </Deferred>
      );
    case 'attachment':
      return (
        <Deferred data="attachments" fallback={<TabLoading />}>
          <AttachmentsTab patientId={patient.id} selectedVisit={visit} />
        </Deferred>
      );
    case 'surveillance':
      return (
        <Deferred data="surveillance" fallback={<TabLoading />}>
          <SurveillanceTab patientId={patient.id} visitId={visit.id} />
        </Deferred>
      );
    case 'billing':
      return (
        <Deferred data="billing" fallback={<TabLoading />}>
          <BillingTab visitId={visit.id} />
        </Deferred>
      );
  }
};

const VisitTabs = ({ patient, visit }: Props) => {
  const { prescription } = usePage<{ prescription: IPrescription | null }>()
    .props;
  const { can } = usePermissions();
  const [requestedTab, setRequestedTab] = useState(() =>
    new URLSearchParams(window.location.search).get('tab'),
  );

  const visibleTabs = VISIT_TABS.filter(
    ({ permission, requiresIpd }) =>
      can(permission) && (!requiresIpd || visit.type === 'IPD'),
  );
  const requestedVisibleTab = visibleTabs.find(
    ({ key }) => key === requestedTab,
  );
  const activeTab = (requestedVisibleTab ?? visibleTabs[0])?.key;

  const handleTabChange = (_: SyntheticEvent, tab: VisitTab) => {
    setRequestedTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url);
  };

  return (
    <>
      <Tabs
        aria-label="Visit History"
        value={activeTab ?? false}
        onChange={handleTabChange}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ pt: 1, px: 1.5, flexShrink: 0 }}
      >
        {visibleTabs.map(({ key, label, icon: Icon, requiresIpd }, index) => {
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
        })}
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
          <VisitTabContent
            key={visit.id}
            tab={activeTab}
            patient={patient}
            visit={visit}
            prescription={prescription}
          />
        ) : (
          <Typography color="text.secondary">
            Your role does not include any part of this visit.
          </Typography>
        )}
      </Box>
    </>
  );
};

export default VisitTabs;
