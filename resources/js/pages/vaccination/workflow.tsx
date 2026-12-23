import { Head, router, usePage } from '@inertiajs/react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowBack,
  AssignmentTurnedIn,
  LocalPharmacy,
  PlayArrow,
  Science,
  Vaccines,
} from '@mui/icons-material';
import { useMemo, useState } from 'react';
import { text } from '@/utils/text';
import { usePermissions } from '@/hooks/use-permissions';
import { useModal } from '@/components/ui/modal';
import AdministerDoseForm from './partials/administer-dose-form';
import AdverseEventForm from './partials/adverse-event-form';
import ExternalDoseForm from './partials/external-dose-form';
import OutcomeForm from './partials/outcome-form';
import PackagePurchaseForm from './partials/package-purchase-form';
import ScreeningForm from './partials/screening-form';
import VaccineStatusCard from './partials/vaccine-status-card';
import {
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
import { formatDate, formatDob, formatPhoneNumber } from '@/utils/format';
type Props = {
  patient: IPatient;
  selectedVisit: IVisit | null;
  allVisits: IVisit[];
  vaccines: IVaccinationWorkflowVaccine[];
  series: IVaccinationSeries[];
  vaccinations: IPatientVaccination[];
  screenings: IVaccinationScreening[];
  packages: IVaccinePackage[];
  patientPackages: IPatientVaccinePackage[];
  outcome: IVaccinationOutcome | null;
  adverseEvents: IVaccinationAdverseEvent[];
};
const STATUS_COLORS: Record<
  IVaccinationWorkflowVaccine['status']['status'],
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  no_history: 'info',
  due: 'warning',
  too_early: 'default',
  complete: 'success',
  not_eligible: 'error',
  interrupted: 'error',
  invalid: 'error',
};
const VaccinationWorkflow = () => {
  const t = text;
  const { openModal, closeModal } = useModal();
  const { can } = usePermissions();
  const canRecord = can('create_vaccination');
  const {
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
  } = usePage<Props>().props;
  const [selectedVaccineId, setSelectedVaccineId] = useState<number | null>(
    () => {
      const dueVaccine = vaccines.find(
        (vaccine) => vaccine.status.status === 'due',
      );
      return dueVaccine?.id ?? vaccines[0]?.id ?? null;
    },
  );
  const selectedVaccine =
    vaccines.find((vaccine) => vaccine.id === selectedVaccineId) ?? null;
  const status = selectedVaccine?.status ?? null;
  const latestScreening = useMemo(() => {
    if (!selectedVaccineId) return null;
    return (
      screenings
        .filter((screening) => screening.vaccine_id === selectedVaccineId)
        .sort((a, b) => b.id - a.id)[0] ?? null
    );
  }, [screenings, selectedVaccineId]);
  const vaccineDoses = useMemo(() => {
    if (!selectedVaccineId) return [];
    return vaccinations.filter(
      (dose) => dose.vaccine?.id === selectedVaccineId,
    );
  }, [vaccinations, selectedVaccineId]);
  const vaccineAdverseEvents = useMemo(() => {
    if (!selectedVaccineId) return [];
    return adverseEvents.filter(
      (event) =>
        event.vaccine_id === selectedVaccineId ||
        event.vaccine?.id === selectedVaccineId,
    );
  }, [adverseEvents, selectedVaccineId]);
  const activeSeries = useMemo(() => {
    if (!status?.series_id) return null;
    return series.find((item) => item.id === status.series_id) ?? null;
  }, [series, status]);
  const startVisit = () => {
    router.post(`/vaccination/patients/${patient.id}/visit`);
  };
  const startSeries = () => {
    if (!selectedVaccine) return;
    router.post(`/vaccination/patients/${patient.id}/series`, {
      vaccine_id: selectedVaccine.id,
    });
  };
  const openScreening = () => {
    openModal({
      title: 'Screening',
      content: (
        <ScreeningForm
          patientId={patient.id}
          visitId={selectedVisit?.id ?? null}
          vaccineId={selectedVaccine?.id ?? null}
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '3xl' },
    });
  };
  const openAdminister = () => {
    if (
      !selectedVaccine ||
      !status?.series_id ||
      !latestScreening ||
      !selectedVisit
    )
      return;
    openModal({
      title: 'Administer {{name}}'.replace(
        '{{name}}',
        String(selectedVaccine.name),
      ),
      content: (
        <AdministerDoseForm
          patientId={patient.id}
          visitId={selectedVisit.id}
          vaccine={selectedVaccine}
          seriesId={status.series_id}
          screeningId={latestScreening.id}
          status={status}
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '3xl' },
    });
  };
  const openExternalDose = () => {
    openModal({
      title: 'Record external dose',
      content: (
        <ExternalDoseForm
          patientId={patient.id}
          visitId={selectedVisit?.id ?? null}
          vaccine={selectedVaccine}
          status={status}
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '3xl' },
    });
  };
  const openOutcome = () => {
    if (!selectedVisit) return;
    openModal({
      title: 'Visit outcome',
      content: (
        <OutcomeForm
          patientId={patient.id}
          visitId={selectedVisit.id}
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '3xl' },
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
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '3xl' },
    });
  };
  const openPackagePurchase = () => {
    openModal({
      title: 'Purchase package',
      content: (
        <PackagePurchaseForm
          patientId={patient.id}
          visitId={selectedVisit?.id ?? null}
          packages={packages}
          onClose={closeModal}
        />
      ),
      config: { maxWidth: '2xl' },
    });
  };
  const needsScreening =
    status?.status === 'due' &&
    (!latestScreening ||
      !latestScreening.eligible ||
      latestScreening.outcome !== 'eligible');
  const canAdminister =
    status?.status === 'due' &&
    Boolean(latestScreening?.eligible) &&
    latestScreening?.outcome === 'eligible' &&
    Boolean(status.series_id) &&
    Boolean(selectedVisit);
  const canStartSeries =
    canRecord &&
    Boolean(selectedVaccine) &&
    !status?.series_id &&
    ['no_history', 'interrupted', 'invalid'].includes(status?.status ?? '');
  return (
    <>
      <Head title={'Vaccination Workflow'} />
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Button
              startIcon={<ArrowBack />}
              onClick={() => router.get('/vaccination')}
              variant="text"
            >
              {'Back to vaccination'}
            </Button>
            <Box>
              <Typography variant="h6">
                {patient.khmer_first_name} {patient.khmer_last_name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}
              >
                <span>{patient.first_name} {patient.last_name} ·</span>
                <span>{formatDob(patient.date_of_birth)} ·</span>
                <span>{formatPhoneNumber(patient.phone_number)}</span>
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1.5}>
            {canRecord && selectedVisit && (
              <Button
                variant="outlined"
                startIcon={<AssignmentTurnedIn />}
                onClick={openOutcome}
              >
                {outcome ? 'Update outcome' : 'Visit outcome'}
              </Button>
            )}
            {canRecord && selectedVisit && (
              <Button
                variant="outlined"
                color="warning"
                startIcon={<Science />}
                onClick={openAdverseEvent}
              >
                {'Record adverse event'}
              </Button>
            )}
          </Stack>
        </Stack>

        {!selectedVisit ? (
          <Alert
            severity="info"
            action={
              can('create_visit') && (
                <Button color="inherit" size="small" onClick={startVisit}>
                  {'Start visit'}
                </Button>
              )
            }
          >
            {'This patient has no active visit. Start a visit to continue.'}
          </Alert>
        ) : (
          <Alert severity={outcome ? 'success' : 'info'}>
            <Stack
              direction="row"
              spacing={0.5}
              sx={{ flexWrap: 'wrap' }}
            >
              <span>{`Visit #${selectedVisit.id} is active`}</span>
              <span>·</span>
              <span>
                {outcome
                  ? t(`patients.vaccination.outcomeLabel.${outcome.outcome}`)
                  : 'No outcome recorded yet'}
              </span>
            </Stack>
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid size={{ lg: 3, xs: 12 }}>
            <Paper
              variant="outlined"
              sx={{ borderRadius: 3, overflow: 'hidden' }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ p: 2, alignItems: 'center' }}
              >
                <Vaccines color="primary" fontSize="small" />
                <Typography variant="subtitle2">{'Vaccines'}</Typography>
              </Stack>
              <Divider />
              <List dense disablePadding>
                {vaccines.map((vaccine) => (
                  <ListItemButton
                    key={vaccine.id}
                    selected={vaccine.id === selectedVaccineId}
                    onClick={() => setSelectedVaccineId(vaccine.id)}
                  >
                    <ListItemText
                      primary={vaccine.name}
                      secondary={'{{doses_completed}} of {{total_doses}} doses'
                        .replace(
                          '{{doses_completed}}',
                          String(vaccine.status.doses_completed),
                        )
                        .replace(
                          '{{total_doses}}',
                          String(vaccine.status.total_doses),
                        )}
                    />
                    <Chip
                      size="small"
                      color={STATUS_COLORS[vaccine.status.status]}
                      label={t(
                        `patients.vaccination.status.${vaccine.status.status}`,
                      )}
                    />
                  </ListItemButton>
                ))}
              </List>
            </Paper>
          </Grid>

          <Grid size={{ lg: 9, xs: 12 }}>
            {!selectedVaccine || !status ? (
              <Paper variant="outlined" sx={{ p: 4, borderRadius: 3 }}>
                <Typography color="text.secondary">
                  {'Select a vaccine to begin.'}
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={3}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      mb: 2,
                    }}
                  >
                    <Box>
                      <Typography variant="h6">
                        {selectedVaccine.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedVaccine.description ?? '—'}
                      </Typography>
                    </Box>
                    {canStartSeries && (
                      <Button
                        variant="contained"
                        startIcon={<PlayArrow />}
                        onClick={startSeries}
                      >
                        {'Start vaccination series'}
                      </Button>
                    )}
                  </Stack>
                  <VaccineStatusCard status={status} />
                  {status.status === 'too_early' &&
                    status.next_dose_due_date && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      {'Next dose cannot be given before {{date}}.'.replace(
                        '{{date}}',
                        String(status.next_dose_due_date),
                      )}
                    </Alert>
                  )}
                  {status.status === 'complete' && (
                    <Alert severity="success" sx={{ mt: 2 }}>
                      {'This patient has completed all recommended doses.'}
                    </Alert>
                  )}
                  {status.status === 'not_eligible' && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {'This patient is outside the eligible age range.'}
                    </Alert>
                  )}
                  {activeSeries?.protocol_note && (
                    <Alert severity="warning" sx={{ mt: 2 }}>
                      {activeSeries.protocol_note}
                    </Alert>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {'Package coverage'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedVaccine.package_coverage
                          ? '{{package}} \u2014 {{remaining}} dose(s) remaining'
                            .replace(
                              '{{package}}',
                              String(
                                selectedVaccine.package_coverage.package_name,
                              ),
                            )
                            .replace(
                              '{{remaining}}',
                              String(
                                selectedVaccine.package_coverage
                                  .remaining_doses,
                              ),
                            )
                          : 'No active package covers this vaccine.'}
                      </Typography>
                    </Box>
                    {canRecord && (
                      <Button
                        variant="outlined"
                        startIcon={<LocalPharmacy />}
                        onClick={openPackagePurchase}
                        disabled={packages.length === 0}
                      >
                        {'Purchase package'}
                      </Button>
                    )}
                  </Stack>
                  {patientPackages.length > 0 && (
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ mt: 2, flexWrap: 'wrap' }}
                    >
                      {patientPackages.map((patientPackage) => (
                        <Chip
                          key={patientPackage.id}
                          size="small"
                          color={
                            patientPackage.status === 'active'
                              ? 'success'
                              : 'default'
                          }
                          label={`${patientPackage.package?.name ?? ''} (${patientPackage.status})`}
                        />
                      ))}
                    </Stack>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      mb: 2,
                    }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {'Screening'}
                    </Typography>
                    {canRecord && (
                      <Button
                        variant="outlined"
                        startIcon={<AssignmentTurnedIn />}
                        onClick={openScreening}
                      >
                        {latestScreening ? 'Update screening' : 'Start screening'}
                      </Button>
                    )}
                  </Stack>
                  {latestScreening ? (
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexWrap: 'wrap', alignItems: 'center' }}
                    >
                      <Chip
                        size="small"
                        color={latestScreening.eligible ? 'success' : 'error'}
                        label={
                          latestScreening.eligible ? 'Eligible' : 'Not eligible'
                        }
                      />
                      <Chip
                        size="small"
                        label={t(
                          `patients.vaccination.screeningOutcomeLabel.${latestScreening.outcome}`,
                        )}
                      />
                      <Chip
                        size="small"
                        variant="outlined"
                        label={
                          latestScreening.consent_given
                            ? 'Consent given'
                            : 'Consent missing'
                        }
                      />
                      {latestScreening.reason && (
                        <Typography variant="body2" color="text.secondary">
                          {latestScreening.reason}
                        </Typography>
                      )}
                    </Stack>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {'No screening recorded for this vaccine.'}
                    </Typography>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      mb: 2,
                    }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {'Administration'}
                    </Typography>
                    {canRecord && (
                      <Stack direction="row" spacing={1.5}>
                        <Button variant="outlined" onClick={openExternalDose}>
                          {'Record external dose'}
                        </Button>
                        <Button
                          variant="contained"
                          startIcon={<Vaccines />}
                          onClick={openAdminister}
                          disabled={
                            !canAdminister ||
                            selectedVaccine.usable_lots.length === 0
                          }
                        >
                          {'Administer dose'}
                        </Button>
                      </Stack>
                    )}
                  </Stack>
                  {needsScreening && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      {
                        'Complete an eligible screening and record consent before administering.'
                      }
                    </Alert>
                  )}
                  {canAdminister &&
                    selectedVaccine.usable_lots.length === 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                      {'No usable vaccine lots. Receive a lot first.'}
                    </Alert>
                  )}
                  {vaccineDoses.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {'No doses recorded for this vaccine.'}
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {vaccineDoses.map((dose) => (
                        <Stack
                          key={dose.id}
                          direction="row"
                          spacing={2}
                          sx={{
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            borderBottom: '1px solid #e2e8f0',
                            pb: 1,
                          }}
                        >
                          <Box>
                            <Typography
                              variant="body2"
                              sx={{ display: 'flex', gap: 0.5, fontWeight: 500 }}
                            >
                              <span>{`Dose ${dose.dose_number}`}</span>
                              <span>· {formatDate(dose.administered_date)}</span>
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {dose.source === 'external'
                                ? 'External \u2014 {{facility}}'.replace(
                                  '{{facility}}',
                                  String(dose.source_facility ?? '—'),
                                )
                                : 'Clinic \u2014 lot {{lot}}'.replace(
                                  '{{lot}}',
                                  String(dose.lot?.lot_number ?? '—'),
                                )}
                              {dose.fee > 0
                                ? ` · $${Number(dose.fee).toFixed(2)}`
                                : ''}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={1}>
                            {dose.covered_by_package && (
                              <Chip
                                size="small"
                                color="success"
                                label={'Package'}
                              />
                            )}
                            {dose.source === 'external' && (
                              <Chip
                                size="small"
                                variant="outlined"
                                label={'External'}
                              />
                            )}
                          </Stack>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{ fontWeight: 600, mb: 2 }}
                  >
                    {'Adverse events'}
                  </Typography>
                  {vaccineAdverseEvents.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {'No adverse events recorded.'}
                    </Typography>
                  ) : (
                    <Stack spacing={1.5}>
                      {vaccineAdverseEvents.map((event) => (
                        <Alert key={event.id} severity="warning">
                          <Typography variant="body2">
                            {event.reaction} · {event.severity}
                          </Typography>
                          <Typography variant="caption">
                            {event.action_taken ?? '—'} · {event.created_at}
                          </Typography>
                        </Alert>
                      ))}
                    </Stack>
                  )}
                </Paper>
              </Stack>
            )}
          </Grid>
        </Grid>
      </Box>
    </>
  );
};
export default VaccinationWorkflow;
