import { useState } from 'react';
import { Link as InertiaLink, usePage } from '@inertiajs/react';
import {
  Add,
  AssignmentOutlined,
  ContentCut,
  FavoriteBorder,
  GroupsOutlined,
  Link,
  MedicationOutlined,
  PeopleOutlined,
  VaccinesOutlined,
  WarningAmber,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  type ChipProps,
  Stack,
  styled,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import { usePermissions } from '@/hooks/use-permissions';

import {
  FIELD_LABELS,
  SECTION_LABELS,
  STATUS_LABELS,
  ADD_LABELS,
  type HistoryRecord,
  type Section,
} from './types';
import Overview from './overview';
import HistoryDialog from './history-dialog';

const SourceLink = styled(InertiaLink)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  fontWeight: 500,
  color: theme.palette.info.dark,
  textDecoration: 'none',
  '&:hover': { textDecoration: 'underline' },
}));

type Props = {
  patientId: number;
};
const icons = {
  overview: AssignmentOutlined,
  conditions: FavoriteBorder,
  surgeries: ContentCut,
  allergies: WarningAmber,
  medications: MedicationOutlined,
  vaccinations: VaccinesOutlined,
  family: GroupsOutlined,
  social: PeopleOutlined,
};
const visitTabs: Record<string, string> = {
  consultation: 'consultation',
  order: 'medication-orders',
  prescription: 'prescription',
  dispensing: 'dispensing',
};
const BADGE_COLORS: Record<string, ChipProps['color']> = {
  active: 'success',
  completed: 'success',
  resolved: 'secondary',
  mild: 'info',
  moderate: 'warning',
  severe: 'error',
  critical: 'error',
};

const renderBadge = (key: string) => (
  <Chip
    size="small"
    color={BADGE_COLORS[key] ?? 'default'}
    variant={key === 'critical' ? 'filled' : 'outlined'}
    label={
      STATUS_LABELS[key] ?? SECTION_LABELS[key as Section | 'overview'] ?? key
    }
  />
);
const MedicalHistory = ({ patientId }: Props) => {
  const { medicalHistory: records } = usePage<{
    medicalHistory: HistoryRecord[];
  }>().props;
  const { can } = usePermissions();
  const [section, setSection] = useState<Section | 'overview'>('overview');
  const [dialog, setDialog] = useState<{
    record?: HistoryRecord;
    readOnly: boolean;
  } | null>(null);
  const rows = records.filter((row) => row.section === section);
  const hasSeverity = section === 'conditions' || section === 'allergies';
  const hasClinician = section !== 'family' && section !== 'social';
  const nameLabel = section === 'overview' ? '' : FIELD_LABELS[section];
  const dateLabel = section === 'conditions' ? 'Diagnosis Date' : 'Date';
  const clinicianLabel =
    section === 'conditions' ? 'Diagnosed By' : 'Clinician';
  const sourceLink = (record: HistoryRecord) => {
    const source = STATUS_LABELS[record.source] ?? record.source;
    const tab = visitTabs[record.source];
    const url =
      record.source === 'vaccination'
        ? route('patients.show', { patient: patientId, section: 'vaccination' })
        : tab && record.visitId
          ? route('patients.show', {
            patient: patientId,
            section: 'visit-history',
            visit: record.visitId,
            tab,
          })
          : null;

    if (!url) {
      return source;
    }

    return (
      <SourceLink href={url}>
        <Link sx={{ fontSize: 16 }} />
        {source}
        {record.source === 'consultation' && ` #C-${record.sourceId}`}
      </SourceLink>
    );
  };

  return (
    <Box sx={{ bgcolor: 'background.paper', minWidth: 0 }}>
      <Tabs
        variant="scrollable"
        scrollButtons="auto"
        value={section}
        onChange={(_, value) => setSection(value)}
        aria-label="Medical History"
        sx={{ pt: 1, px: 1.5 }}
      >
        {Object.entries(icons).map(([key, Icon]) => (
          <Tab
            key={key}
            id={`history-${key}`}
            aria-controls="history-panel"
            iconPosition="start"
            icon={<Icon sx={{ fontSize: 16 }} />}
            value={key}
            label={SECTION_LABELS[key as Section | 'overview'] ?? key}
          />
        ))}
      </Tabs>
      <Box
        role="tabpanel"
        id="history-panel"
        aria-labelledby={`history-${section}`}
      >
        {section === 'overview' ? (
          <Overview records={records} onManage={setSection} />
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
                  {SECTION_LABELS[section]}
                </Typography>
                {section === 'conditions' && (
                  <Typography variant="body2" color="text.secondary">
                    Diagnoses from consultations and patient history records.
                  </Typography>
                )}
              </Box>
              {can('create_medical_history') && (
                <Button
                  variant="contained"
                  startIcon={<Add sx={{ fontSize: 16 }} />}
                  onClick={() => setDialog({ readOnly: false })}
                >
                  {ADD_LABELS[section]}
                </Button>
              )}
            </Stack>
            <TableContainer>
              <Table
                size="small"
                aria-label={SECTION_LABELS[section]}
                sx={{
                  '& .MuiTableCell-root': {
                    px: 2,
                    py: 1.5,
                    borderColor: 'divider',
                  },
                  '& .MuiTableCell-head': {
                    bgcolor: 'action.hover',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    borderTop: 1,
                    borderColor: 'divider',
                    py: 1,
                  },
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell>{nameLabel}</TableCell>
                    <TableCell>{dateLabel}</TableCell>
                    <TableCell>Status</TableCell>
                    {hasSeverity && <TableCell>Severity</TableCell>}
                    {hasClinician && <TableCell>{clinicianLabel}</TableCell>}
                    <TableCell>Source</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((record) => (
                    <TableRow key={record.id} hover>
                      <TableCell
                        sx={{
                          minWidth: 160,
                          maxWidth: 320,
                          overflowWrap: 'anywhere',
                          fontWeight: 600,
                        }}
                      >
                        {record.name}
                        {record.dose && (
                          <Typography component="div" variant="caption">
                            {`Dose ${record.dose}`}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>
                        {record.date || '—'}
                      </TableCell>
                      <TableCell>{renderBadge(record.status)}</TableCell>
                      {hasSeverity && (
                        <TableCell>
                          {record.severity ? renderBadge(record.severity) : '—'}
                        </TableCell>
                      )}
                      {hasClinician && (
                        <TableCell
                          sx={{ overflowWrap: 'anywhere', minWidth: 100 }}
                        >
                          {record.clinician || '—'}
                        </TableCell>
                      )}
                      <TableCell>{sourceLink(record)}</TableCell>
                      <TableCell>
                        <Stack
                          direction="row"
                          sx={{ gap: 1, justifyContent: 'flex-end' }}
                        >
                          <Button
                            size="small"
                            variant="outlined"
                            color="secondary"
                            onClick={() =>
                              setDialog({ record, readOnly: true })
                            }
                          >
                            View Details
                          </Button>
                          {record.editable && can('update_medical_history') && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() =>
                                setDialog({ record, readOnly: false })
                              }
                            >
                              Edit
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!rows.length && (
                    <TableRow>
                      <TableCell
                        colSpan={5 + Number(hasSeverity) + Number(hasClinician)}
                        align="center"
                      >
                        <Typography
                          sx={{ py: 5 }}
                          color="text.secondary"
                          variant="body2"
                        >
                          No records yet
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            {dialog && (
              <HistoryDialog
                patientId={patientId}
                section={section}
                {...dialog}
                onClose={() => setDialog(null)}
                suggestions={[...new Set(rows.map((row) => row.name))]}
              />
            )}
          </>
        )}
      </Box>
    </Box>
  );
};

export default MedicalHistory;
