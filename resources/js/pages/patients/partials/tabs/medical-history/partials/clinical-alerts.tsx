import { HealthAndSafetyOutlined } from '@mui/icons-material';
import { Alert, Box, Stack, Typography } from '@mui/material';

import { getHistoryLabel, HISTORY_SECTIONS, type HistoryRecord } from '../types';

type Props = {
  records: HistoryRecord[];
};

const isHighSeverity = ({ severity }: HistoryRecord) =>
  severity === 'severe' || severity === 'critical';

const isClinicalAlert = (record: HistoryRecord) => {
  const isAllergy = record.section === 'allergies';

  return (
    (isAllergy && record.source === 'profile') ||
    (record.status === 'active' && (isAllergy || isHighSeverity(record)))
  );
};

const ClinicalAlerts = ({ records }: Props) => {
  const alerts = records.filter(isClinicalAlert);

  return (
    <>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', mb: 1.5 }}>
        <HealthAndSafetyOutlined color="info" fontSize="small" />
        <Typography component="h3" variant="subtitle1">
          Important Clinical Alerts
        </Typography>
      </Stack>
      {!alerts.length && (
        <Typography sx={{ typography: 'body2', color: 'text.secondary' }}>
          No alerts recorded
        </Typography>
      )}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: 1.5,
        }}
      >
        {alerts.map((record) => {
          const status = record.source === 'profile' ? 'recorded' : record.status;

          return (
            <Alert
              key={record.id}
              role="note"
              severity={isHighSeverity(record) ? 'error' : 'warning'}
            >
              <Typography variant="subtitle2">{record.name}</Typography>
              <Typography variant="body2">
                <Box component="span" sx={{ mr: 0.5 }}>
                  {HISTORY_SECTIONS[record.section]?.label} ·
                </Box>
                {getHistoryLabel(status)}
                {record.severity && ` · ${getHistoryLabel(record.severity)}`}
              </Typography>
              {record.notes && record.notes !== record.name && (
                <Typography variant="body2">{record.notes}</Typography>
              )}
            </Alert>
          );
        })}
      </Box>
    </>
  );
};

export default ClinicalAlerts;
