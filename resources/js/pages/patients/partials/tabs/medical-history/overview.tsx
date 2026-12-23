import {
  HealthAndSafetyOutlined,
  MedicalServicesOutlined,
  MedicationOutlined,
  MonitorHeartOutlined,
  VaccinesOutlined,
  WarningAmberOutlined,
} from '@mui/icons-material';
import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';

import { formatDate } from '@/utils/format';

import {
  SECTION_LABELS,
  STATUS_LABELS,
  type HistoryRecord,
  type Section,
} from './types';

type Props = {
  records: HistoryRecord[];
  onManage: (section: Section) => void;
};
const panel = {
  bgcolor: 'background.paper',
  border: 1,
  borderColor: 'divider',
  borderRadius: 1,
  minWidth: 0,
  p: 2,
};
const secondary = { typography: 'body2', color: 'text.secondary' };
const isActive = (record: HistoryRecord) => record.status === 'active';
const isHighSeverity = (record: HistoryRecord) =>
  record.severity === 'severe' || record.severity === 'critical';
const latestDate = (records: HistoryRecord[]) => {
  const latest = records.reduce(
    (date, record) => (record.date && record.date > date ? record.date : date),
    '',
  );

  return latest ? formatDate(latest) : '—';
};
const Overview = ({ records, onManage }: Props) => {
  const sectionRecords = (section: Section) =>
    records.filter((record) => record.section === section);
  const conditions = sectionRecords('conditions');
  const allergies = sectionRecords('allergies');
  const medications = sectionRecords('medications');
  const vaccinations = sectionRecords('vaccinations');
  const surgeries = sectionRecords('surgeries');
  const activeConditions = conditions.filter(isActive);
  const currentMedications = medications.filter(isActive);
  const alerts = records.filter((record) => {
    const isAllergy = record.section === 'allergies';

    if (isAllergy && record.source === 'profile') {
      return true;
    }

    return isActive(record) && (isAllergy || isHighSeverity(record));
  });
  const summary = [
    {
      label: 'Active Conditions',
      count: activeConditions.length,
      detail: 'Resolved',
      value: conditions.filter((record) => record.status === 'resolved').length,
      icon: MonitorHeartOutlined,
      color: 'info',
    },
    {
      label: 'Allergy Records',
      count: allergies.length,
      detail: 'Active',
      value: allergies.filter(isActive).length,
      icon: WarningAmberOutlined,
      color: 'error',
    },
    {
      label: 'Current Medications',
      count: currentMedications.length,
      detail: 'Stopped',
      value: medications.filter((record) => record.status === 'stopped').length,
      icon: MedicationOutlined,
      color: 'success',
    },
    {
      label: 'Vaccination History',
      count: vaccinations.length,
      detail: 'Latest',
      value: latestDate(vaccinations),
      icon: VaccinesOutlined,
      color: 'info',
    },
    {
      label: 'Surgical History',
      count: surgeries.length,
      detail: 'Latest',
      value: latestDate(surgeries),
      icon: MedicalServicesOutlined,
      color: 'primary',
    },
  ] as const;
  const lists = [
    {
      section: 'conditions',
      label: 'Active Conditions',
      items: activeConditions,
    },
    {
      section: 'medications',
      label: 'Current Medications',
      items: currentMedications,
    },
  ] as const;

  return (
    <Stack
      sx={{
        p: 3,
        gap: 3,
        overflowWrap: 'anywhere',
        containerType: 'inline-size',
      }}
    >
      <Typography component="h2" variant="h6">
        Medical Summary
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: '1fr',
          '@container (min-width: 330px) and (max-width: 819px)': {
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            '& > :last-child': { gridColumn: '1 / -1' },
          },
          '@container (min-width: 820px)': {
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          },
        }}
      >
        {summary.map(({ label, count, detail, value, icon: Icon, color }) => (
          <Box key={label} sx={panel}>
            <Stack
              direction="row"
              sx={{
                gap: 1,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Typography component="h3" sx={{ ...secondary, fontWeight: 500 }}>
                {label}
              </Typography>
              <Box
                sx={{
                  borderRadius: 1,
                  p: 0.75,
                  display: 'flex',
                  color: `${color}.dark`,
                  bgcolor: (theme) =>
                    theme.alpha(theme.palette[color].main, 0.08),
                }}
              >
                <Icon sx={{ fontSize: 19 }} />
              </Box>
            </Stack>
            <Typography sx={{ fontSize: 28, fontWeight: 700 }}>
              {count}
            </Typography>
            <Typography sx={secondary}>
              {detail} · {value}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box component="section" sx={panel}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center', mb: 1.5 }}>
          <HealthAndSafetyOutlined color="info" fontSize="small" />
          <Typography component="h3" variant="subtitle1">
            Important Clinical Alerts
          </Typography>
        </Stack>
        {!alerts.length && (
          <Typography sx={secondary}>No alerts recorded</Typography>
        )}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns:
              'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
            gap: 1.5,
          }}
        >
          {alerts.map((record) => {
            const highSeverity = isHighSeverity(record);
            const status =
              record.source === 'profile' ? 'recorded' : record.status;

            return (
              <Alert
                key={record.id}
                role="note"
                severity={highSeverity ? 'error' : 'warning'}
              >
                <Typography variant="subtitle2">{record.name}</Typography>
                <Typography variant="body2">
                  <Box component="span" sx={{ mr: 0.5 }}>
                    {SECTION_LABELS[record.section]} ·
                  </Box>
                  {STATUS_LABELS[status] ?? status}
                  {record.severity &&
                    ` · ${STATUS_LABELS[record.severity] ?? record.severity}`}
                </Typography>
                {record.notes && record.notes !== record.name && (
                  <Typography variant="body2">{record.notes}</Typography>
                )}
              </Alert>
            );
          })}
        </Box>
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns:
            'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
          gap: 2,
        }}
      >
        {lists.map(({ section, label, items }) => (
          <Box component="section" key={section} sx={panel}>
            <Stack
              direction="row"
              sx={{
                gap: 1,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Typography component="h3" variant="subtitle1">
                {label}
              </Typography>
              <Button
                size="small"
                aria-label={`Manage ${label}`}
                onClick={() => onManage(section)}
              >
                Manage
              </Button>
            </Stack>
            {!items.length && (
              <Typography sx={{ ...secondary, mt: 1 }}>
                No records yet
              </Typography>
            )}
            {items.map((record) => (
              <Stack
                key={record.id}
                direction="row"
                sx={{
                  alignItems: 'center',
                  gap: 1,
                  justifyContent: 'space-between',
                  py: 1.5,
                  '& + &': { borderTop: 1, borderColor: 'divider' },
                }}
              >
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                    {record.name}
                  </Typography>
                  {record.date && (
                    <Typography sx={secondary}>
                      {formatDate(record.date)}
                    </Typography>
                  )}
                  {record.notes && (
                    <Typography sx={secondary}>{record.notes}</Typography>
                  )}
                </Box>
                <Chip
                  size="small"
                  color="success"
                  variant="outlined"
                  label={STATUS_LABELS[record.status] ?? record.status}
                />
              </Stack>
            ))}
          </Box>
        ))}
      </Box>
    </Stack>
  );
};

export default Overview;
