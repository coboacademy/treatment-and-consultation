import {
  Box,
  Button,
  Chip,
  List,
  ListItemButton,
  Typography,
} from '@mui/material';

import type { IVisit, IVisitWithMetaData } from '@/interfaces';
import { usePermissions } from '@/hooks/use-permissions';
import { formatCreatedDateTime } from '@/utils/format';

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

  if (allVisits.length === 0) {
    return (
      <Typography
        sx={{
          py: 4,
          textAlign: 'center',
          color: 'text.disabled',
          fontSize: 14,
        }}
      >
        No visits yet
      </Typography>
    );
  }

  return (
    <List
      disablePadding
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overscrollBehaviorY: 'contain',
      }}
    >
      {allVisits.map((visit) => {
        const isSelected = selectedVisit?.id === visit.id;
        const isActive = visit.status === 'active';

        return (
          <ListItemButton
            key={visit.id}
            ref={isSelected ? revealSelectedVisit : undefined}
            onClick={() => onVisitSelect(visit.id)}
            selected={isSelected}
            sx={{
              mt: 1,
              px: 1.5,
              py: 1.25,
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 0.75,
              borderRadius: 1,
              border: 1,
              borderColor: isSelected ? 'primary.main' : 'divider',
              borderLeftWidth: 3,
              bgcolor: isSelected ? 'action.selected' : 'background.paper',
              transition:
                'background-color 150ms ease-in-out, border-color 150ms ease-in-out, box-shadow 150ms ease-in-out',
              '&:hover': {
                bgcolor: 'action.hover',
                boxShadow: 1,
              },
            }}
          >
            <Box
              sx={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: isSelected ? 600 : 500,
                    color: isSelected ? 'text.primary' : 'text.secondary',
                  }}
                >
                  {`Started ${formatCreatedDateTime(visit.created_at)}`}
                </Typography>
                {!isActive && (
                  <Typography
                    sx={{
                      mt: 0.25,
                      fontSize: 12,
                      color: 'text.secondary',
                    }}
                  >
                    {`Ended ${formatCreatedDateTime(visit.closed_at ?? visit.updated_at)}`}
                  </Typography>
                )}
              </Box>
              <Chip
                label={visit.type}
                size="small"
                color={visit.type === 'IPD' ? 'warning' : 'info'}
                sx={{ fontWeight: 500 }}
              />
            </Box>

            {isActive && can('update_visit') && (
              <Box
                sx={{
                  width: '100%',
                  display: 'flex',
                  gap: 1,
                }}
              >
                {visit.type === 'OPD' && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={(event) => {
                      event.stopPropagation();
                      onAdmit(visit.id);
                    }}
                  >
                    Admit
                  </Button>
                )}
                <Button
                  size="small"
                  color="warning"
                  variant="outlined"
                  onClick={(event) => {
                    event.stopPropagation();
                    onClose(visit.id);
                  }}
                >
                  Close
                </Button>
              </Box>
            )}
          </ListItemButton>
        );
      })}
    </List>
  );
};

export default VisitList;
