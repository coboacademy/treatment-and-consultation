import { Box, Card, Chip, Typography } from '@mui/material';

import type { StatusBadge } from '@/config/status-badges';

import { PANEL_SX } from './panel';

export type Summary = {
  title: string;
  count: number;
  note: string;
  noteSx?: StatusBadge['sx'];
};

type Props = {
  items: Summary[];
};

const SummaryStrip = ({ items }: Props) => {
  return (
    <Card sx={PANEL_SX}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, 1fr)',
            md: `repeat(${Math.min(items.length, 3)}, 1fr)`,
            lg: `repeat(${items.length}, 1fr)`,
          },
          rowGap: 2,
          py: 2,
          ml: '-1px',
        }}
      >
        {items.map(({ title, count, note, noteSx }) => (
          <Box
            key={title}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 1,
              px: 2,
              borderLeft: 1,
              borderColor: 'divider',
            }}
          >
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {title}
            </Typography>
            <Typography
              variant="h2"
              component="p"
              sx={{ mt: 'auto', fontWeight: 'light' }}
            >
              {count}
            </Typography>
            {noteSx ? (
              <Chip size="small" label={note} sx={noteSx} />
            ) : (
              <Typography
                variant="body2"
                sx={{ py: 0.25, color: 'text.secondary' }}
              >
                {note}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Card>
  );
};

export default SummaryStrip;
