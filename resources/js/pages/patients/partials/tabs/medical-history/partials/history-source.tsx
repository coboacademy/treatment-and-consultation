import { Link as InertiaLink } from '@inertiajs/react';
import { Link } from '@mui/icons-material';
import { styled } from '@mui/material';

import { getHistoryLabel, type HistoryRecord } from '../types';

type Props = {
  patientId: number;
  record: HistoryRecord;
};

const VISIT_TABS: Record<string, string> = {
  consultation: 'consultation',
  order: 'medication-orders',
  prescription: 'prescription',
  dispensing: 'dispensing',
};

const SourceLink = styled(InertiaLink)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  fontWeight: 500,
  color: theme.palette.info.dark,
  textDecoration: 'none',
  '&:hover': { textDecoration: 'underline' },
}));

const getSourceUrl = (
  patientId: number,
  { source, visitId }: HistoryRecord,
) => {
  if (source === 'vaccination') {
    return route('patients.show', { patient: patientId, section: 'vaccination' });
  }

  const tab = VISIT_TABS[source];

  if (!tab || !visitId) {
    return null;
  }

  return route('patients.show', {
    patient: patientId,
    section: 'visit-history',
    visit: visitId,
    tab,
  });
};

const HistorySource = ({ patientId, record }: Props) => {
  const label = getHistoryLabel(record.source);
  const url = getSourceUrl(patientId, record);

  if (!url) {
    return label;
  }

  return (
    <SourceLink href={url}>
      <Link sx={{ fontSize: 16 }} />
      {label}
      {record.source === 'consultation' && ` #C-${record.sourceId}`}
    </SourceLink>
  );
};

export default HistorySource;
