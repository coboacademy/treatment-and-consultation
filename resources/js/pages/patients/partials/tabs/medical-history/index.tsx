import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import {
  Add,
  AssignmentOutlined,
  ContentCut,
  FavoriteBorder,
  GroupsOutlined,
  MedicationOutlined,
  PeopleOutlined,
  VaccinesOutlined,
  WarningAmber,
} from '@mui/icons-material';
import { Box, Button, Stack, Tab, Tabs, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';

import HistoryDialog from './history-dialog';
import Overview from './overview';
import HistoryDetails from './partials/history-details';
import HistoryTable from './partials/history-table';
import {
  HISTORY_SECTIONS,
  type HistoryRecord,
  type Section,
} from './types';

type Props = {
  patientId: number;
};

const SECTION_TABS = [
  { key: 'overview', icon: AssignmentOutlined },
  { key: 'conditions', icon: FavoriteBorder },
  { key: 'surgeries', icon: ContentCut },
  { key: 'allergies', icon: WarningAmber },
  { key: 'medications', icon: MedicationOutlined },
  { key: 'vaccinations', icon: VaccinesOutlined },
  { key: 'family', icon: GroupsOutlined },
  { key: 'social', icon: PeopleOutlined },
] as const;

const MedicalHistory = ({ patientId }: Props) => {
  const { medicalHistory } = usePage<{
    medicalHistory: HistoryRecord[];
  }>().props;
  const { can } = usePermissions();
  const { openModal } = useModal();
  const [activeTab, setActiveTab] = useState<Section | 'overview'>('overview');
  const sectionRecords = medicalHistory.filter(
    ({ section }) => section === activeTab,
  );

  const openHistoryDetails = (record: HistoryRecord) => {
    openModal({
      title: 'View Details',
      content: <HistoryDetails record={record} />,
      config: { maxWidth: 'sm' },
    });
  };

  const openHistoryForm = (record?: HistoryRecord) => {
    if (activeTab === 'overview') {
      return;
    }

    const { entryLabel } = HISTORY_SECTIONS[activeTab];

    openModal({
      title: `${record ? 'Edit' : 'Add'} ${entryLabel}`,
      content: (
        <HistoryDialog
          patientId={patientId}
          section={activeTab}
          record={record}
          suggestions={[...new Set(sectionRecords.map(({ name }) => name))]}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  return (
    <Box sx={{ bgcolor: 'background.paper', minWidth: 0 }}>
      <Tabs
        variant="scrollable"
        scrollButtons="auto"
        value={activeTab}
        onChange={(_, value) => setActiveTab(value)}
        aria-label="Medical History"
        sx={{ pt: 1, px: 1.5 }}
      >
        {SECTION_TABS.map(({ key, icon: Icon }) => (
          <Tab
            key={key}
            id={`history-${key}`}
            aria-controls="history-panel"
            iconPosition="start"
            icon={<Icon sx={{ fontSize: 16 }} />}
            value={key}
            label={key === 'overview' ? 'Overview' : HISTORY_SECTIONS[key].label}
          />
        ))}
      </Tabs>
      <Box
        role="tabpanel"
        id="history-panel"
        aria-labelledby={`history-${activeTab}`}
      >
        {activeTab === 'overview' ? (
          <Overview records={medicalHistory} onManage={setActiveTab} />
        ) : (
          <>
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 2,
                flexWrap: 'wrap',
                p: 3,
              }}
            >
              <Box>
                <Typography component="h2" variant="h6">
                  {HISTORY_SECTIONS[activeTab].label}
                </Typography>
                {activeTab === 'conditions' && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Diagnoses from consultations and patient history records.
                  </Typography>
                )}
              </Box>
              {can('create_medical_history') && (
                <Button
                  variant="contained"
                  startIcon={<Add sx={{ fontSize: 16 }} />}
                  onClick={() => openHistoryForm()}
                >
                  {`Add ${HISTORY_SECTIONS[activeTab].entryLabel}`}
                </Button>
              )}
            </Stack>
            <Box sx={{ px: 3, pb: 3 }}>
              <HistoryTable
                patientId={patientId}
                section={activeTab}
                records={sectionRecords}
                canUpdate={can('update_medical_history')}
                onView={openHistoryDetails}
                onEdit={openHistoryForm}
              />
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
};

export default MedicalHistory;
