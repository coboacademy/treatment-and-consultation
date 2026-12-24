import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { ArrowBack, AssignmentTurnedIn, Science } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IPatient,
  IPatientVaccination,
  IPatientVaccinePackage,
  IVaccinationAdverseEvent,
  IVaccinationOutcome,
  IVaccinationScreening,
  IVaccinationSeries,
  IVaccinationWorkflowVaccine,
  IVaccinePackage,
  IVisit,
} from '@/interfaces';
import { formatVaccinationDate, formatPhoneNumber } from '@/utils/format';
import { getKhmerName } from '@/utils/helpers';

import AdministrationSection from './partials/administration-section';
import AdverseEventForm from './partials/adverse-event-form';
import AdverseEventsSection from './partials/adverse-events-section';
import OutcomeForm from './partials/outcome-form';
import PackageSection from './partials/package-section';
import ScreeningSection from './partials/screening-section';
import { OUTCOME_LABELS } from './partials/status-labels';
import StatusSection from './partials/status-section';
import VaccineList from './partials/vaccine-list';

type Props = {
  patient: IPatient;
  selectedVisit: IVisit | null;
  vaccines: IVaccinationWorkflowVaccine[];
  series: IVaccinationSeries[];
  vaccinations: IPatientVaccination[];
  screenings: IVaccinationScreening[];
  packages: IVaccinePackage[];
  patientPackages: IPatientVaccinePackage[];
  outcome: IVaccinationOutcome | null;
  adverseEvents: IVaccinationAdverseEvent[];
};

const getInitialVaccineId = (vaccines: IVaccinationWorkflowVaccine[]) => {
  const dueVaccine = vaccines.find(
    (vaccine) => vaccine.status.status === 'due',
  );

  return dueVaccine?.id ?? vaccines[0]?.id ?? null;
};

const VaccinationWorkflow = ({
  patient,
  selectedVisit,
  vaccines,
  series,
  vaccinations,
  screenings,
  packages,
  patientPackages,
  outcome,
  adverseEvents,
}: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const [selectedVaccineId, setSelectedVaccineId] = useState(() =>
    getInitialVaccineId(vaccines),
  );

  const visitId = selectedVisit?.id ?? null;
  const canRecordOnVisit = can('create_vaccination') && Boolean(selectedVisit);
  const selectedVaccine =
    vaccines.find((vaccine) => vaccine.id === selectedVaccineId) ?? null;
  const activeSeries = series.find(
    (item) => item.id === selectedVaccine?.status.series_id,
  );
  const latestScreening =
    screenings
      .filter((screening) => screening.vaccine_id === selectedVaccineId)
      .sort((a, b) => b.id - a.id)[0] ?? null;
  const vaccineDoses = selectedVaccineId
    ? vaccinations.filter((dose) => dose.vaccine?.id === selectedVaccineId)
    : [];
  const vaccineAdverseEvents = adverseEvents.filter(
    (event) =>
      event.vaccine_id === selectedVaccineId ||
      event.vaccine?.id === selectedVaccineId,
  );

  const openOutcome = () => {
    if (!selectedVisit) return;

    openModal({
      title: 'Visit outcome',
      content: (
        <OutcomeForm patientId={patient.id} visitId={selectedVisit.id} />
      ),
      config: { preventClickAway: true, maxWidth: '3xl' },
    });
  };

  const openAdverseEvent = () => {
    if (!selectedVisit) return;

    openModal({
      title: 'Record adverse event',
      content: (
        <AdverseEventForm
          patientId={patient.id}
          visitId={selectedVisit.id}
          vaccinations={vaccineDoses}
        />
      ),
      config: { preventClickAway: true, maxWidth: '3xl' },
    });
  };

  return (
    <>
      <Head title="Vaccination Workflow" />
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Button
              startIcon={<ArrowBack />}
              onClick={() => router.get(route('vaccination.index'))}
              variant="text"
            >
              Back to vaccination
            </Button>
            <Box>
              <Typography variant="h6">{getKhmerName(patient)}</Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}
              >
                <span>
                  {patient.first_name} {patient.last_name} ·
                </span>
                <span>{formatVaccinationDate(patient.date_of_birth)} ·</span>
                <span>{formatPhoneNumber(patient.phone_number)}</span>
              </Typography>
            </Box>
          </Stack>
          {canRecordOnVisit && (
            <Stack direction="row" spacing={1.5}>
              <Button
                variant="outlined"
                startIcon={<AssignmentTurnedIn />}
                onClick={openOutcome}
              >
                {outcome ? 'Update outcome' : 'Visit outcome'}
              </Button>
              <Button
                variant="outlined"
                color="warning"
                startIcon={<Science />}
                onClick={openAdverseEvent}
              >
                Record adverse event
              </Button>
            </Stack>
          )}
        </Stack>

        {selectedVisit ? (
          <Alert severity={outcome ? 'success' : 'info'}>
            <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
              <span>{`Visit #${selectedVisit.id} is active`}</span>
              <span>·</span>
              <span>
                {outcome
                  ? OUTCOME_LABELS[outcome.outcome]
                  : 'No outcome recorded yet'}
              </span>
            </Stack>
          </Alert>
        ) : (
          <Alert
            severity="info"
            action={
              can('create_visit') && (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() =>
                    router.post(route('vaccination.visit', patient.id))
                  }
                >
                  Start visit
                </Button>
              )
            }
          >
            This patient has no active visit. Start a visit to continue.
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid size={{ lg: 3, xs: 12 }}>
            <VaccineList
              vaccines={vaccines}
              selectedVaccineId={selectedVaccineId}
              onSelect={setSelectedVaccineId}
            />
          </Grid>

          <Grid size={{ lg: 9, xs: 12 }}>
            {selectedVaccine ? (
              <Stack spacing={3}>
                <StatusSection
                  patientId={patient.id}
                  vaccine={selectedVaccine}
                  protocolNote={activeSeries?.protocol_note}
                />
                <PackageSection
                  patientId={patient.id}
                  visitId={visitId}
                  coverage={selectedVaccine.package_coverage}
                  packages={packages}
                  patientPackages={patientPackages}
                />
                <ScreeningSection
                  patientId={patient.id}
                  visitId={visitId}
                  vaccineId={selectedVaccine.id}
                  screening={latestScreening}
                />
                <AdministrationSection
                  patientId={patient.id}
                  visitId={visitId}
                  vaccine={selectedVaccine}
                  screening={latestScreening}
                  doses={vaccineDoses}
                />
                <AdverseEventsSection adverseEvents={vaccineAdverseEvents} />
              </Stack>
            ) : (
              <Paper variant="outlined" sx={{ p: 4, borderRadius: 3 }}>
                <Typography color="text.secondary">
                  Select a vaccine to begin.
                </Typography>
              </Paper>
            )}
          </Grid>
        </Grid>
      </Box>
    </>
  );
};

export default VaccinationWorkflow;
