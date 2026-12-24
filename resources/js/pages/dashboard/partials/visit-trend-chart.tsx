import { Box, Paper, Stack, Typography } from '@mui/material';
import { blue, deepPurple } from '@mui/material/colors';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';

import type { IDashboardVisitDay } from '@/interfaces';
import { formatDate } from '@/utils/format';

import ChartPanel from './chart-panel';

type Props = {
  days: IDashboardVisitDay[];
};

type SeriesKey = 'opd' | 'ipd';

const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: 'opd', label: 'Outpatient (OPD)', color: blue[600] },
  { key: 'ipd', label: 'Inpatient (IPD)', color: deepPurple[500] },
];

const PLOT_HEIGHT = 200;
const AXIS_WIDTH = 28;

const getTickStep = (max: number) => {
  const roughStep = max / 4;

  if (roughStep <= 1) {
    return 1;
  }

  const power = 10 ** Math.floor(Math.log10(roughStep));

  return (
    [1, 2, 5, 10]
      .map((multiple) => multiple * power)
      .find((step) => step >= roughStep) ?? roughStep
  );
};

const getStepPath = (values: number[], top: number) =>
  values
    .map((value, index) => {
      const y = 100 - (value / top) * 100;

      return `${index === 0 ? 'M0' : 'V'}${index === 0 ? `,${y}` : y}H${index + 1}`;
    })
    .join('');

const getTooltipShift = (index: number, count: number) => {
  if (index < count / 3) {
    return '0%';
  }

  return index >= (count * 2) / 3 ? '-100%' : '-50%';
};

const VisitTrendChart = ({ days }: Props) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const max = Math.max(...days.flatMap(({ opd, ipd }) => [opd, ipd]));
  const step = getTickStep(max);
  const top = Math.max(1, Math.ceil(max / step)) * step;
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  const axisDays = [days[0], days[Math.floor(days.length / 2)], days[days.length - 1]];
  const activeDay = activeIndex === null ? undefined : days[activeIndex];
  const activePosition =
    activeIndex === null ? 0 : ((activeIndex + 0.5) / days.length) * 100;

  const handlePointer = (event: PointerEvent<HTMLElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * days.length);

    setActiveIndex(Math.min(days.length - 1, Math.max(0, index)));
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    const change = { ArrowLeft: -1, ArrowRight: 1 }[event.key];

    if (!change) {
      return;
    }

    event.preventDefault();
    setActiveIndex((index) =>
      Math.min(
        days.length - 1,
        Math.max(0, (index ?? days.length - 1) + change),
      ),
    );
  };

  const legend = (
    <Stack direction="row" sx={{ ml: 'auto', gap: 2 }}>
      {SERIES.map(({ key, label, color }) => (
        <Stack
          key={key}
          direction="row"
          sx={{ alignItems: 'center', gap: 0.75 }}
        >
          <Box sx={{ width: 14, height: 2, bgcolor: color }} />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {label}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );

  return (
    <ChartPanel
      title="Visits per day"
      period="Last 30 days"
      legend={legend}
      emptyText="No visits in the last 30 days"
      isEmpty={max === 0}
      columns={['Date', ...SERIES.map(({ label }) => label)]}
      rows={days.map(({ date, opd, ipd }) => [
        formatDate(date),
        String(opd),
        String(ipd),
      ])}
    >
      <Box sx={{ position: 'relative', height: PLOT_HEIGHT }}>
        {ticks.map((tick) => (
          <Box
            key={tick}
            aria-hidden
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: `${(tick / top) * 100}%`,
              display: 'flex',
              alignItems: 'center',
              height: 0,
            }}
          >
            <Typography
              variant="caption"
              sx={{
                width: AXIS_WIDTH,
                flexShrink: 0,
                color: 'text.secondary',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {tick}
            </Typography>
            <Box sx={{ flex: 1, borderTop: 1, borderColor: 'divider' }} />
          </Box>
        ))}
        <Box
          role="group"
          tabIndex={0}
          aria-label="Visits per day chart. Use the left and right arrow keys to read each day."
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActiveIndex(null)}
          onFocus={() => setActiveIndex((index) => index ?? days.length - 1)}
          onBlur={() => setActiveIndex(null)}
          onKeyDown={handleKeyDown}
          sx={{ position: 'absolute', inset: 0, left: AXIS_WIDTH }}
        >
          <svg
            aria-hidden
            viewBox={`0 0 ${days.length} 100`}
            preserveAspectRatio="none"
            width="100%"
            height="100%"
            style={{ display: 'block', overflow: 'visible' }}
          >
            {SERIES.map(({ key, color }) => {
              const path = getStepPath(
                days.map((day) => day[key]),
                top,
              );

              return (
                <g key={key}>
                  <path
                    d={`${path}V100H0Z`}
                    fill={color}
                    fillOpacity={0.1}
                  />
                  <path
                    d={path}
                    fill="none"
                    stroke={color}
                    strokeWidth={2}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>
          {activeDay && activeIndex !== null && (
            <>
              <Box
                sx={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${activePosition}%`,
                  borderLeft: 1,
                  borderColor: 'text.secondary',
                  pointerEvents: 'none',
                }}
              />
              <Paper
                role="status"
                elevation={3}
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: `${activePosition}%`,
                  transform: `translateX(${getTooltipShift(activeIndex, days.length)})`,
                  px: 1.5,
                  py: 1,
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                }}
              >
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {formatDate(activeDay.date)}
                </Typography>
                {SERIES.map(({ key, label, color }) => (
                  <Stack
                    key={key}
                    direction="row"
                    sx={{ alignItems: 'center', gap: 1 }}
                  >
                    <Box sx={{ width: 14, height: 2, bgcolor: color }} />
                    <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                      {activeDay[key]}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: 'text.secondary' }}
                    >
                      {label}
                    </Typography>
                  </Stack>
                ))}
              </Paper>
            </>
          )}
        </Box>
      </Box>
      <Stack
        aria-hidden
        direction="row"
        sx={{
          mt: 1,
          pl: `${AXIS_WIDTH}px`,
          justifyContent: 'space-between',
        }}
      >
        {axisDays.map(
          (day) =>
            day && (
              <Typography
                key={day.date}
                variant="caption"
                sx={{ color: 'text.secondary' }}
              >
                {formatDate(day.date).slice(0, 5)}
              </Typography>
            ),
        )}
      </Stack>
    </ChartPanel>
  );
};

export default VisitTrendChart;
