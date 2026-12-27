import {
  Box,
  Button,
  Chip,
  List,
  ListItemButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

import { VISIT_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';
import type { IVisit, IVisitWithMetaData } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';

import VisitTypeChip from './visit-type-chip';

type Props = {
  allVisits: IVisit[];
  selectedVisit: IVisitWithMetaData | null;
  onVisitSelect: (visitId: number) => void;
  onAdmit: (visitId: number) => void;
  onClose: (visitId: number) => void;
};

const revealSelectedVisit = (item: HTMLElement | null) => {
  if (!item?.parentElement) {
    return;
  }

  const list = item.parentElement;
  const bottom = item.offsetTop + item.offsetHeight;

  if (item.offsetTop < list.scrollTop) {
    list.scrollTop = item.offsetTop;
  } else if (bottom > list.scrollTop + list.clientHeight) {
    list.scrollTop = bottom - list.clientHeight;
  }
};

const VisitList = ({
  allVisits,
  selectedVisit,
  onVisitSelect,
  onAdmit,
  onClose,
}: Props) => {
  const { can } = usePermissions();
  const canUpdateVisit = can('update_visit');

  if (allVisits.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
        No visits yet
      </Typography>
    );
  }

  return (
    <List
      aria-label="Patient visits"
      disablePadding
      sx={{
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        flex: 1,
        gap: 1,
        minHeight: 0,
        p: 0.5,
        overflowY: 'auto',
        overscrollBehaviorY: 'contain',
      }}
    >
      {allVisits.map((visit) => {
        const isSelected = selectedVisit?.id === visit.id;
        const isActive = visit.status === 'active';
        const status = isActive ? VISIT_STATUS.active : VISIT_STATUS.closed;

        return (
          <Paper
            key={visit.id}
            component="li"
            variant="outlined"
            ref={isSelected ? revealSelectedVisit : undefined}
            sx={{
              flexShrink: 0,
              borderColor: isSelected ? 'primary.main' : 'divider',
              borderRadius: 2,
            }}
          >
            <ListItemButton
              component="button"
              type="button"
              aria-current={isSelected ? 'true' : undefined}
              // selected={isSelected}
              onClick={() => onVisitSelect(visit.id)}
              sx={{
                width: '100%',
                textAlign: 'left',
                flexDirection: 'column',
                alignItems: 'stretch',
                borderRadius: 0,
                px: 1.5,
                py: 1.25,
                gap: 0.75,
              }}
            >
              <Stack
                component="span"
                direction="row"
                sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 0.75 }}
              >
                <Typography component="span" variant="subtitle2">
                  {`Visit #${visit.id}`}
                </Typography>
                <Stack component="span" direction="row" sx={{ gap: 0.5 }}>
                  <VisitTypeChip type={visit.type} />
                  <Chip component="span" label={status.label} size="small" sx={status.sx} />
                </Stack>
              </Stack>

              <Stack component="span" sx={{ gap: 0.25 }}>
                <Typography component="span" variant="caption" color="text.secondary">
                  {`Started ${formatCreatedDateTime(visit.created_at)}`}
                </Typography>
                {!isActive && (
                  <Typography component="span" variant="caption" color="text.secondary">
                    {`Ended ${formatCreatedDateTime(visit.closed_at ?? visit.updated_at)}`}
                  </Typography>
                )}
              </Stack>
            </ListItemButton>

            {isActive && canUpdateVisit && (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  px: 1.5,
                  py: 1,
                  borderTop: 1,
                  borderColor: 'divider',
                }}
              >
                {visit.type === 'OPD' && (
                  <Button size="small" variant="outlined" onClick={() => onAdmit(visit.id)}>
                    Admit
                  </Button>
                )}
                <Button size="small" color="warning" variant="outlined" onClick={() => onClose(visit.id)}>
                  Close
                </Button>
              </Box>
            )}
          </Paper>
        );
      })}
    </List>
  );
};

export default VisitList;
