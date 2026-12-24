import { Box, Stack, Tooltip, Typography } from '@mui/material';
import { green } from '@mui/material/colors';

import type { IDashboardPaymentDay } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';

import ChartPanel from './chart-panel';

type Props = {
  days: IDashboardPaymentDay[];
  period: string;
};

const PLOT_HEIGHT = 200;

const compactPrice = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const PaymentsChart = ({ days, period }: Props) => {
  const axisDays = [
    ...new Set([
      days[0],
      days[Math.floor(days.length / 2)],
      days[days.length - 1],
    ]),
  ];
  const max = Math.max(...days.map(({ total }) => total));

  return (
    <ChartPanel
      title="Payments received"
      period={period}
      emptyText="No payments in this period"
      isEmpty={max === 0}
      legend={
        <Typography
          variant="caption"
          sx={{ ml: 'auto' }}
        >{`Peak ${compactPrice.format(max)}`}</Typography>
      }
      columns={['Date', 'Payments received']}
      rows={days.map(({ date, total }) => [
        formatDate(date),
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
        {days.map(({ date, total }) => (
          <Tooltip
            key={date}
            title={`${formatDate(date)}: ${formatPrice(total)}`}
          >
            <Stack
              sx={{
                flex: 1,
                minWidth: 0,
                alignItems: 'center',
                justifyContent: 'flex-end',
                '&:hover > div': { bgcolor: green[700] },
              }}
            >
              <Box
                sx={{
                  width: '65%',
                  maxWidth: 48,
                  height: `${(total / max) * 85}%`,
                  borderRadius: '4px 4px 0 0',
                  bgcolor: green[600],
                }}
              />
            </Stack>
          </Tooltip>
        ))}
      </Stack>
      <Stack
        aria-hidden
        direction="row"
        sx={{ mt: 1, justifyContent: 'space-between' }}
      >
        {axisDays.map(({ date }) => (
          <Typography
            key={date}
            variant="caption"
            sx={{ color: 'text.secondary' }}
          >
            {formatDate(date).slice(0, 5)}
          </Typography>
        ))}
      </Stack>
    </ChartPanel>
  );
};

export default PaymentsChart;
