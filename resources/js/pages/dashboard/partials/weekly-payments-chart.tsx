import { Box, Stack, Tooltip, Typography } from '@mui/material';
import { deepOrange } from '@mui/material/colors';

import type { IDashboardPaymentWeek } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';

import ChartPanel from './chart-panel';

type Props = {
  weeks: IDashboardPaymentWeek[];
};

const PLOT_HEIGHT = 200;

const compactPrice = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const WeeklyPaymentsChart = ({ weeks }: Props) => {
  const max = Math.max(...weeks.map(({ total }) => total));

  return (
    <ChartPanel
      title="Payments received"
      period="Per week, last 8 weeks"
      emptyText="No payments in the last 8 weeks"
      isEmpty={max === 0}
      columns={['Week starting', 'Payments received']}
      rows={weeks.map(({ week_start, total }) => [
        formatDate(week_start),
        formatPrice(total),
      ])}
    >
      <Stack
        aria-hidden
        direction="row"
        sx={{
          height: PLOT_HEIGHT,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {weeks.map(({ week_start, total }) => (
          <Tooltip
            key={week_start}
            title={`Week of ${formatDate(week_start)}: ${formatPrice(total)}`}
          >
            <Stack
              sx={{
                flex: 1,
                minWidth: 0,
                alignItems: 'center',
                justifyContent: 'flex-end',
                '&:hover > div': { bgcolor: deepOrange[700] },
              }}
            >
              <Typography variant="caption">
                {compactPrice.format(total)}
              </Typography>
              <Box
                sx={{
                  width: '65%',
                  maxWidth: 48,
                  height: `${(total / max) * 85}%`,
                  borderRadius: '4px 4px 0 0',
                  bgcolor: deepOrange[600],
                }}
              />
            </Stack>
          </Tooltip>
        ))}
      </Stack>
      <Stack aria-hidden direction="row" sx={{ mt: 1 }}>
        {weeks.map(({ week_start }, index) => (
          <Typography
            key={week_start}
            variant="caption"
            sx={{
              flex: 1,
              minWidth: 0,
              textAlign: 'center',
              color: 'text.secondary',
            }}
          >
            {index === weeks.length - 1
              ? 'This week'
              : formatDate(week_start).slice(0, 5)}
          </Typography>
        ))}
      </Stack>
    </ChartPanel>
  );
};

export default WeeklyPaymentsChart;
