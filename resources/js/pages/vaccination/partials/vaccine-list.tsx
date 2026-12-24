import { Vaccines } from '@mui/icons-material';
import {
  Chip,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

import type { IVaccinationWorkflowVaccine } from '@/interfaces';

import {
  DOSE_STATUS_LABELS,
  getDoseProgress,
  STATUS_COLORS,
} from './status-labels';

type Props = {
  vaccines: IVaccinationWorkflowVaccine[];
  selectedVaccineId: number | null;
  onSelect: (vaccineId: number) => void;
};

const VaccineList = ({ vaccines, selectedVaccineId, onSelect }: Props) => {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <Stack direction="row" spacing={1} sx={{ p: 2, alignItems: 'center' }}>
        <Vaccines color="primary" fontSize="small" />
        <Typography variant="subtitle2">Vaccines</Typography>
      </Stack>
      <Divider />
      <List dense disablePadding>
        {vaccines.map((vaccine) => (
          <ListItemButton
            key={vaccine.id}
            selected={vaccine.id === selectedVaccineId}
            onClick={() => onSelect(vaccine.id)}
          >
            <ListItemText
              primary={vaccine.name}
              secondary={getDoseProgress(vaccine.status)}
            />
            <Chip
              size="small"
              color={STATUS_COLORS[vaccine.status.status]}
              label={DOSE_STATUS_LABELS[vaccine.status.status]}
            />
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
};

export default VaccineList;
