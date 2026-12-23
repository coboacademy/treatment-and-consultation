import { useState } from 'react';
import { usePermissions } from '@/hooks/use-permissions';
import { Link, usePage } from '@inertiajs/react';
import {
  Add,
  AssignmentOutlined,
  ContentCut,
  FavoriteBorder,
  GroupsOutlined,
  Link as LinkIcon,
  MedicationOutlined,
  PeopleOutlined,
  VaccinesOutlined,
  WarningAmber,
} from '@mui/icons-material';
import {
  Box,
  Button,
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

const SourceLink = styled(Link)(({ theme }) => ({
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
const badgeColors: Record<string, [string, string]> = {
  active: ['#dcfce7', '#166534'],
  completed: ['#dcfce7', '#166534'],
  resolved: ['#eef2ff', '#47507d'],
  mild: ['#e0f2fe', '#075985'],
  moderate: ['#ffedd5', '#9a3412'],
  severe: ['#fee2e2', '#b91c1c'],
  critical: ['#b91c1c', '#fff'],
};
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
  const nameLabel =
    section === 'overview' ? '' : FIELD_LABELS[section];
  const dateLabel = section === 'conditions' ? 'Diagnosis Date' : 'Date';
  const clinicianLabel =
    section === 'conditions' ? 'Diagnosed By' : 'Clinician';
  const badge = (key: string) => {
    const [bgcolor, color] = badgeColors[key] ?? ['#f1f5f9', '#475569'];
    return (
      <Box
        component="span"
        sx={{
          bgcolor,
          color,
          fontWeight: 600,
          borderRadius: 8,
          px: 1,
          py: 0.25,
          fontSize: 12,
          whiteSpace: 'nowrap',
        }}
      >
        {STATUS_LABELS[key] ?? SECTION_LABELS[key as Section | 'overview'] ?? key}
      </Box>
    );
  };
  const sourceLink = (record: HistoryRecord) => {
    const source = STATUS_LABELS[record.source] ?? record.source;
    const tab = visitTabs[record.source];
    const url =
      record.source === 'vaccination'
        ? `/patients/${patientId}?section=vaccination`
        : tab && record.visitId
          ? `/patients/${patientId}?section=visit-history&visit=${record.visitId}&tab=${tab}`
          : null;
    if (!url) return source;
    return (
      <SourceLink href={url}>
        <LinkIcon sx={{ fontSize: 16 }} />
        {source}
        {record.source === 'consultation' && ` #C-${record.sourceId}`}
      </SourceLink>
    );
  };
  return (
    <Box sx={{ bgcolor: 'white', minWidth: 0 }}>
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
                gap: 1.5,
                flexWrap: 'wrap',
                p: 2,
              }}
            >
              <Box>
                <Typography
                  component="h2"
                  sx={{ fontSize: 19, fontWeight: 600, color: '#1e293b' }}
                >
                  {SECTION_LABELS[section]}
                </Typography>
                {section === 'conditions' && (
                  <Typography variant="body2" color="text.secondary">
                    {
                      'Diagnoses from consultations and patient history records.'
                    }
                  </Typography>
                )}
              </Box>
              {can('create_medical_history') && (
                <Button
                  variant="contained"
                  color="primary"
                  disableElevation
                  startIcon={<Add />}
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
                    px: 1.75,
                    py: 1.5,
                    fontSize: 13,
                    color: '#334155',
                    borderColor: '#e0e6ef',
                  },
                  '& .MuiTableCell-head': {
                    bgcolor: '#f2f4fc',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    borderTop: '1px solid #dce3ed',
                    py: 1,
                  },
                  '& .MuiButton-root': {
                    minWidth: 0,
                    whiteSpace: 'nowrap',
                    px: 1.25,
                    py: 0.25,
                    borderColor: '#cbd5e1',
                    fontSize: 12,
                    borderRadius: '6px',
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
                      <TableCell>{badge(record.status)}</TableCell>
                      {hasSeverity && (
                        <TableCell>
                          {record.severity ? badge(record.severity) : '—'}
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
                            variant="outlined"
                            color="inherit"
                            onClick={() =>
                              setDialog({ record, readOnly: true })
                            }
                          >
                            View Details
                          </Button>
                          {record.editable && can('update_medical_history') && (
                            <Button
                              variant="outlined"
                              sx={{ color: '#0369a1' }}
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
