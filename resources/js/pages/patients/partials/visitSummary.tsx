import type { IVisitWithMetaData } from '@/interfaces/IVisit';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

type Props = {
  visit: IVisitWithMetaData;
};

const VisitSummary = ({ visit }: Props) => {
  const { t, i18n } = useTranslation();
  const isActive = visit.status === 'active';
  const isInpatient = visit.type === 'IPD';
  const dateFormat = new Intl.DateTimeFormat(
    i18n.language.startsWith('km') ? 'km-KH' : 'en-US',
    { month: 'short', day: 'numeric', year: 'numeric' },
  );
  const start = dateFormat.format(new Date(visit.created_at));
  const end = dateFormat.format(new Date(visit.closed_at ?? visit.updated_at));
  const closedDates = start === end ? start : `${start} – ${end}`;
  const dates = isActive
    ? t('patients.show.startedOn', { date: start })
    : closedDates;

  return (
    <Stack sx={{ minWidth: 0, gap: 0.625 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1.25 }}
      >
        <Typography
          component="h2"
          sx={{
            fontSize: 18,
            fontWeight: 650,
            lineHeight: 1.35,
            color: '#172b38',
          }}
        >
          {t('patients.show.visitNumber', { id: visit.id })}
        </Typography>
        <Box
          component="span"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            px: 1,
            py: 0.25,
            borderRadius: '999px',
            fontSize: 12,
            lineHeight: 1.5,
            fontWeight: 500,
            bgcolor: isActive ? '#e4f7ee' : '#eef2f6',
            color: isActive ? '#126647' : '#47596d',
            '&::before': {
              content: '""',
              width: 6,
              height: 6,
              borderRadius: '50%',
              bgcolor: isActive ? '#159568' : '#78899c',
            },
          }}
        >
          {t(isActive ? 'patients.show.ongoing' : 'patients.show.discharged')}
        </Box>
      </Stack>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
          color: '#586b7b',
          fontSize: 13,
        }}
      >
        <Box
          component="span"
          sx={{
            fontWeight: 650,
            fontSize: 12,
            letterSpacing: '0.04em',
            color: isInpatient ? '#905b16' : '#006963',
          }}
        >
          {t(
            isInpatient
              ? 'patients.show.inpatientVisit'
              : 'patients.show.outpatientVisit',
          )}
        </Box>
        <Box
          component="span"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
        >
          <CalendarMonthOutlined sx={{ fontSize: 16, color: '#738496' }} />
          {dates}
        </Box>
      </Stack>
    </Stack>
  );
};

export default VisitSummary;
