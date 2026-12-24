import { Head, router, usePoll } from '@inertiajs/react';
import { Refresh } from '@mui/icons-material';
import {
  Box,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { grey } from '@mui/material/colors';
import { useState } from 'react';

import { usePermissions } from '@/hooks/use-permissions';
import { formatDate } from '@/utils/format';

import DashboardSection from './partials/dashboard-section';
import PaymentsChart from './partials/payments-chart';
import QuickActions from './partials/quick-actions';
import {
  getCards,
  getDashboardSections,
  type DashboardData,
  type SectionKey,
} from './partials/sections';
import SummaryStrip from './partials/summary-strip';
import VisitTrendChart from './partials/visit-trend-chart';

const REFRESH_INTERVAL = 60_000;
const PERIODS = {
  '7': 'Last 7 days',
  '30': 'Last 30 days',
  '90': 'Last 90 days',
  year: 'This year',
};

const Dashboard = (props: DashboardData) => {
  usePoll(REFRESH_INTERVAL);

  const { can } = usePermissions();
  const [refreshing, setRefreshing] = useState(false);
  const {
    visitTrend,
    dailyPayments,
    period,
    mine,
    expanded,
    page,
    pageSize,
    today,
    updatedAt,
    doctors,
  } = props;
  const nursing = can('administer_medication') && !can('create_consultation');
  const sections = getDashboardSections(props);
  const cards = getCards(props, sections, nursing);
  const visible = sections.filter(({ count }) => count > 0);

  const priority = ({ key, urgent }: (typeof sections)[number]) => {
    if (nursing && (key === 'dosesDue' || key === 'vaccinationDueAlerts')) {
      return urgent ? 0 : 2;
    }

    return urgent ? 1 : 3;
  };

  visible.sort((a, b) => priority(a) - priority(b));

  const filter = (changes: {
    period?: string;
    mine?: number;
    section?: SectionKey | null;
    page?: number;
  }) => {
    const params = {
      period,
      mine: Number(mine),
      section: expanded,
      page,
      ...changes,
    };
    router.get(
      route('dashboard'),
      Object.fromEntries(Object.entries(params).filter(([, value]) => value)),
      {
        preserveScroll: true,
        preserveState: true,
        replace: true,
      },
    );
  };

  return (
    <>
      <Head title="Dashboard" />
      <Stack
        spacing={2.5}
        sx={{ p: { xs: 2, md: 3 }, minHeight: '100%', bgcolor: grey[100] }}
      >
        <Stack
          direction="row"
          sx={{
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
          }}
        >
          <Typography variant="h5" component="h1">
            Dashboard
          </Typography>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {`${formatDate(today)} · Updated ${updatedAt}`}
            </Typography>
            <Tooltip title="Refresh dashboard">
              <IconButton
                aria-label="Refresh dashboard"
                loading={refreshing}
                onClick={() => {
                  setRefreshing(true);
                  router.reload({ onFinish: () => setRefreshing(false) });
                }}
              >
                <Refresh />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
        <QuickActions doctors={doctors} today={today} />
        {cards.length ? (
          <SummaryStrip items={cards} />
        ) : (
          <Typography color="text.secondary">
            Your role does not include any part of the dashboard.
          </Typography>
        )}
        {props.canFilter && (
          <FormControlLabel
            control={
              <Switch
                checked={mine}
                onChange={(_, checked) =>
                  filter({ mine: Number(checked), page: 1 })
                }
              />
            }
            label="My appointments"
          />
        )}
        {mine && !props.summaries.appointments?.count && (
          <Typography color="text.secondary">
            No appointments assigned to you today.
          </Typography>
        )}
        {visible.length > 0 && (
          <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
            {visible.map((section) => (
              <Grid
                key={section.key}
                size={{ xs: 12, lg: visible.length === 1 ? 12 : 6 }}
              >
                <DashboardSection
                  section={section}
                  page={expanded === section.key ? page : null}
                  pageSize={pageSize}
                  onPage={(next) =>
                    filter({
                      section: next ? section.key : null,
                      page: next ?? 1,
                    })
                  }
                />
              </Grid>
            ))}
          </Grid>
        )}
        {(visitTrend || dailyPayments) && (
          <Box>
            <Stack
              direction="row"
              sx={{
                mb: 2,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="h6" component="h2">
                Analytics
              </Typography>
              <TextField
                select
                label="Chart period"
                size="small"
                value={period}
                onChange={(event) => filter({ period: event.target.value })}
              >
                {Object.entries(PERIODS).map(([value, label]) => (
                  <MenuItem key={value} value={value}>
                    {label}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Grid container spacing={2}>
              {visitTrend && (
                <Grid size={{ xs: 12, lg: dailyPayments ? 7 : 12 }}>
                  <VisitTrendChart days={visitTrend} period={PERIODS[period]} />
                </Grid>
              )}
              {dailyPayments && (
                <Grid
                  id="payments"
                  tabIndex={-1}
                  size={{ xs: 12, lg: visitTrend ? 5 : 12 }}
                >
                  <PaymentsChart
                    days={dailyPayments}
                    period={PERIODS[period]}
                  />
                </Grid>
              )}
            </Grid>
          </Box>
        )}
      </Stack>
    </>
  );
};

export default Dashboard;
