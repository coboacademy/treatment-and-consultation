import {
  Box,
  Button,
  DialogActions,
  DialogContent,
  Typography,
} from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { formatDate } from '@/utils/format';

import { getHistoryLabel, getSectionFields, type HistoryRecord } from '../types';

type Props = {
  record: HistoryRecord;
};

const HistoryDetails = ({ record }: Props) => {
  const { closeModal } = useModal();
  const { nameLabel, dateLabel, clinicianLabel } = getSectionFields(
    record.section,
  );
  const details = [
    { label: nameLabel, value: record.name, isWide: true },
    { label: dateLabel, value: record.date && formatDate(record.date) },
    { label: 'Status', value: getHistoryLabel(record.status) },
    {
      label: 'Severity',
      value: record.severity && getHistoryLabel(record.severity),
    },
    { label: clinicianLabel, value: record.clinician },
    { label: 'Source', value: getHistoryLabel(record.source) },
    { label: 'Clinical Notes', value: record.notes, isWide: true },
  ].filter(({ value }) => value);

  return (
    <>
      <DialogContent dividers>
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,minmax(0,1fr))' },
            gap: 3,
            my: 1,
            overflowWrap: 'anywhere',
          }}
        >
          {details.map(({ label, value, isWide }) => (
            <Box key={label} sx={{ gridColumn: isWide ? '1 / -1' : 'auto' }}>
              <Typography
                component="dt"
                variant="caption"
                sx={{ color: 'text.secondary' }}
              >
                {label}
              </Typography>
              <Typography
                component="dd"
                variant="body2"
                sx={{ whiteSpace: 'pre-wrap' }}
              >
                {value}
              </Typography>
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button
          variant="outlined"
          color="secondary"
          onClick={() => closeModal()}
        >
          Close
        </Button>
      </DialogActions>
    </>
  );
};

export default HistoryDetails;
