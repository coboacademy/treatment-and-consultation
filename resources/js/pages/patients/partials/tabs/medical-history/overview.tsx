import {
  HealthAndSafetyOutlined,
  MedicalServicesOutlined,
  MedicationOutlined,
  MonitorHeartOutlined,
  VaccinesOutlined,
  WarningAmberOutlined,
} from '@mui/icons-material';
import { Box, Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { formatDate } from '@/utils/date';
import type { HistoryRecord, Section } from './types';

type Props = {
  records: HistoryRecord[];
  onManage: (section: Section) => void;
};

const panel = {
  bgcolor: 'white',
  border: '1px solid #d7dee7',
  borderRadius: '12px',
  minWidth: 0,
  p: 2,
};
const heading = { fontSize: 16, fontWeight: 600 };
const secondary = { fontSize: 13, color: '#536174' };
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
  const { t } = useTranslation();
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
    if (isAllergy && record.source === 'profile') return true;
    return isActive(record) && (isAllergy || isHighSeverity(record));
  });

  const summary = [
    {
      label: t('medicalHistory.activeConditions'),
      count: activeConditions.length,
      detail: t('medicalHistory.resolved'),
      value: conditions.filter((record) => record.status === 'resolved').length,
      icon: MonitorHeartOutlined,
      color: '#185078',
      bg: '#e6f2ff',
    },
    {
      label: t('medicalHistory.knownAllergies'),
      count: allergies.length,
      detail: t('medicalHistory.active'),
      value: allergies.filter(isActive).length,
      icon: WarningAmberOutlined,
      color: '#b42328',
      bg: '#ffe4e4',
    },
    {
      label: t('medicalHistory.currentMedications'),
      count: currentMedications.length,
      detail: t('medicalHistory.stopped'),
      value: medications.filter((record) => record.status === 'stopped').length,
      icon: MedicationOutlined,
      color: '#167449',
      bg: '#dcfce7',
    },
    {
      label: t('medicalHistory.vaccinations'),
      count: vaccinations.length,
      detail: t('medicalHistory.latest'),
      value: latestDate(vaccinations),
      icon: VaccinesOutlined,
      color: '#185078',
      bg: '#e6f2ff',
    },
    {
      label: t('medicalHistory.surgeries'),
      count: surgeries.length,
      detail: t('medicalHistory.latest'),
      value: latestDate(surgeries),
      icon: MedicalServicesOutlined,
      color: '#6747af',
      bg: '#f1eaff',
    },
  ];
  const lists = [
    {
      section: 'conditions',
      label: t('medicalHistory.activeConditions'),
      items: activeConditions,
    },
    {
      section: 'medications',
      label: t('medicalHistory.currentMedications'),
      items: currentMedications,
    },
  ] as const;

  return (
    <Stack
      sx={{
        p: 2,
        gap: 2,
        color: '#1e293b',
        bgcolor: '#fff',
        overflowWrap: 'anywhere',
        containerType: 'inline-size',
      }}
    >
      <Typography component="h2" sx={{ fontSize: 20, fontWeight: 600 }}>
        {t('medicalHistory.summary')}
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
        {summary.map(
          ({ label, count, detail, value, icon: Icon, color, bg }) => (
            <Box key={label} sx={panel}>
              <Stack
                direction="row"
                sx={{
                  gap: 1,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Typography
                  component="h3"
                  sx={{ ...secondary, fontWeight: 500 }}
                >
                  {label}
                </Typography>
                <Box
                  sx={{
                    borderRadius: '8px',
                    p: 0.75,
                    display: 'flex',
                    color,
                    bgcolor: bg,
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
          ),
        )}
      </Box>
      <Box component="section" sx={panel}>
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center', mb: 1.5 }}>
          <HealthAndSafetyOutlined sx={{ color: '#185078', fontSize: 20 }} />
          <Typography component="h3" sx={heading}>
            {t('medicalHistory.alerts')}
          </Typography>
        </Stack>
        {!alerts.length && (
          <Typography sx={secondary}>{t('medicalHistory.noAlerts')}</Typography>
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
              <Stack
                direction="row"
                key={record.id}
                sx={{
                  gap: 1.25,
                  p: 1.5,
                  borderRadius: '9px',
                  border: '1px solid',
                  borderColor: highSeverity ? '#fecaca' : '#fed7aa',
                  bgcolor: highSeverity ? '#fff2f2' : '#fff7ed',
                  color: highSeverity ? '#9f1c24' : '#92400e',
                }}
              >
                <WarningAmberOutlined sx={{ mt: 0.25, fontSize: 20 }} />
                <Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                    {record.name}
                  </Typography>
                  <Typography sx={{ fontSize: 13 }}>
                    {t(`medicalHistory.${record.section}`)} ·{' '}
                    {t(`medicalHistory.${status}`)}
                    {record.severity &&
                      ` · ${t(`medicalHistory.${record.severity}`)}`}
                  </Typography>
                  {record.notes && record.notes !== record.name && (
                    <Typography sx={{ fontSize: 13 }}>
                      {record.notes}
                    </Typography>
                  )}
                </Box>
              </Stack>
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
              <Typography component="h3" sx={heading}>
                {label}
              </Typography>
              <Button
                size="small"
                aria-label={`${t('medicalHistory.manage')} ${label}`}
                onClick={() => onManage(section)}
                sx={{ color: '#185078' }}
              >
                {t('medicalHistory.manage')}
              </Button>
            </Stack>
            {!items.length && (
              <Typography sx={{ ...secondary, mt: 1 }}>
                {t('medicalHistory.empty')}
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
                  '& + &': { borderTop: '1px solid #e2e8f0' },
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
                <Box
                  component="span"
                  sx={{
                    bgcolor: '#dcfce7',
                    color: '#166534',
                    fontSize: 12,
                    fontWeight: 500,
                    px: 1,
                    py: 0.25,
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t(`medicalHistory.${record.status}`)}
                </Box>
              </Stack>
            ))}
          </Box>
        ))}
      </Box>
    </Stack>
  );
};

export default Overview;
