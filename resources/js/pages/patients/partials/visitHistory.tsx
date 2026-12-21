import { IVisit, IVisitWithMetaData } from '@/interfaces/IVisit';
import { formatCreatedDateTime } from '@/utils/date';
import {
  Box,
  Button,
  Chip,
  List,
  ListItemButton,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

type Props = {
  allVisits: IVisit[];
  selectedVisit: IVisitWithMetaData | null;
  onVisitSelect: (visitId: number) => void;
  onAdmit: (visitId: number) => void;
  onClose: (visitId: number) => void;
};

const TYPE_COLORS: Record<IVisit['type'], { main: string; tint: string }> = {
  IPD: { main: '#a66a19', tint: '#fff5e4' },
  OPD: { main: '#006963', tint: '#edf9f7' },
};

// Reveal an older visit after navigation without scrolling the patient page.
const revealSelectedVisit = (item: HTMLElement | null) => {
  if (!item?.parentElement) return;

  const list = item.parentElement;
  const bottom = item.offsetTop + item.offsetHeight;
  if (item.offsetTop < list.scrollTop) {
    list.scrollTop = item.offsetTop;
  } else if (bottom > list.scrollTop + list.clientHeight) {
    list.scrollTop = bottom - list.clientHeight;
  }
};

const VisitHistory = ({
  allVisits,
  selectedVisit,
  onVisitSelect,
  onAdmit,
  onClose,
}: Props) => {
  const { t } = useTranslation();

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
        {t('patients.show.noVisits')}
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
      {allVisits.map((v) => {
        const isSelected = selectedVisit?.id === v.id;
        const { main, tint } = TYPE_COLORS[v.type];

        return (
          <ListItemButton
            key={v.id}
            ref={isSelected ? revealSelectedVisit : undefined}
            onClick={() => onVisitSelect(v.id)}
            selected={isSelected}
            sx={{
              mt: 1,
              px: 1.5,
              py: 1.25,
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 0.75,
              borderRadius: '9px',
              border: 1,
              borderColor: isSelected ? main : 'divider',
              borderLeft: `3px solid ${isSelected ? '#008178' : 'rgba(100, 116, 139, 0.25)'}`,
              bgcolor: isSelected ? tint : 'background.paper',
              boxShadow: isSelected
                ? 'inset 0 0 0 1px rgba(0, 129, 120, 0.16)'
                : 0,
              transition:
                'background-color 150ms ease-in-out, border-color 150ms ease-in-out, box-shadow 150ms ease-in-out',
              '&:hover': {
                bgcolor: isSelected ? tint : 'rgba(100, 116, 139, 0.06)',
                boxShadow: isSelected
                  ? 'inset 0 0 0 1px rgba(0, 129, 120, 0.22)'
                  : 1,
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
                  {t('patients.show.startedOn', {
                    date: formatCreatedDateTime(v.created_at),
                  })}
                </Typography>
                {v.status !== 'active' && (
                  <Typography
                    sx={{
                      mt: 0.25,
                      fontSize: 12,
                      color: 'text.secondary',
                    }}
                  >
                    {t('patients.show.endedOn', {
                      date: formatCreatedDateTime(v.closed_at ?? v.updated_at),
                    })}
                  </Typography>
                )}
              </Box>
              <Chip
                label={v.type}
                size="small"
                color={v.type === 'IPD' ? 'warning' : 'info'}
                sx={{ fontWeight: 500 }}
              />
            </Box>

            {v.status === 'active' && (
              <Box
                sx={{
                  width: '100%',
                  display: 'flex',
                  gap: 1,
                }}
              >
                {v.type === 'OPD' && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={(event) => {
                      event.stopPropagation();
                      onAdmit(v.id);
                    }}
                    sx={{ fontSize: 12, py: 0.375 }}
                  >
                    {t('patients.show.admit')}
                  </Button>
                )}
                <Button
                  size="small"
                  color="warning"
                  variant="outlined"
                  onClick={(event) => {
                    event.stopPropagation();
                    onClose(v.id);
                  }}
                  sx={{ fontSize: 12, py: 0.375 }}
                >
                  {t('common.close')}
                </Button>
              </Box>
            )}
          </ListItemButton>
        );
      })}
    </List>
  );
};

export default VisitHistory;
