import { Head, usePoll } from '@inertiajs/react';
import { Box, Grid, Typography } from '@mui/material';
import { grey } from '@mui/material/colors';

import DashboardSection from './partials/dashboard-section';
import { getDashboardSections, type DashboardData } from './partials/sections';
import SummaryStrip from './partials/summary-strip';
import VisitTrendChart from './partials/visit-trend-chart';
import WeeklyPaymentsChart from './partials/weekly-payments-chart';

const REFRESH_INTERVAL = 60_000;

const Dashboard = (props: DashboardData) => {
  usePoll(REFRESH_INTERVAL);

  const { visitTrend, weeklyPayments } = props;
  const sections = getDashboardSections(props);

  return (
    <>
      <Head title="Dashboard" />
      <Box sx={{ p: 3, minHeight: '100%', bgcolor: grey[100] }}>
        <Typography variant="h3" component="h1" sx={{ mb: 3, fontWeight: 'regular' }}>
          Dashboard
        </Typography>
        {sections.length === 0 ? (
          <Typography sx={{ color: 'text.secondary' }}>
            Your role does not include any part of the dashboard.
          </Typography>
        ) : (
          <SummaryStrip items={sections} />
        )}
        <Grid container spacing={2} sx={{ mt: 2 }}>
          {visitTrend && (
            <Grid size={{ xs: 12, lg: weeklyPayments ? 7 : 12 }}>
              <VisitTrendChart days={visitTrend} />
            </Grid>
          )}
          {weeklyPayments && (
            <Grid size={{ xs: 12, lg: visitTrend ? 5 : 12 }}>
              <WeeklyPaymentsChart weeks={weeklyPayments} />
            </Grid>
          )}
        </Grid>
        <Grid container spacing={2} sx={{ mt: 2, alignItems: 'flex-start' }}>
          {sections.map(({ title, emptyText, rows }) => (
            <Grid key={title} size={{ xs: 12, lg: 6 }}>
              <DashboardSection
                title={title}
                emptyText={emptyText}
                rows={rows}
              />
            </Grid>
          ))}
        </Grid>
      </Box>
    </>
  );
};

export default Dashboard;
