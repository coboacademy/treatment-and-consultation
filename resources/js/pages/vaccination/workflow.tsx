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
import { useTranslation } from 'react-i18next';
import { useModal } from '@/components/modal';
import AdministerDoseForm from './partials/AdministerDoseForm';
import AdverseEventForm from './partials/AdverseEventForm';
import ExternalDoseForm from './partials/ExternalDoseForm';
import OutcomeForm from './partials/OutcomeForm';
import PackagePurchaseForm from './partials/PackagePurchaseForm';
import ScreeningForm from './partials/ScreeningForm';
import VaccineStatusCard from './partials/VaccineStatusCard';
import { IPatient } from '@/interfaces/IPatient';
import { IPatientVaccination } from '@/interfaces/IPatientVaccination';
import {
  IPatientVaccinePackage,
  IVaccinationAdverseEvent,
  IVaccinationOutcome,
  IVaccinationScreening,
  IVaccinationSeries,
  IVaccinationWorkflowVaccine,
  IVaccinePackage,
} from '@/interfaces/IVaccination';
import { IVisit } from '@/interfaces/IVisit';
import { formatDate, formatDob } from '@/utils/date';
import { formatPhoneNumber } from '@/utils/phone';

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
  const { t } = useTranslation();
  const { openModal, closeModal } = useModal();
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

  const [selectedVaccineId, setSelectedVaccineId] = useState<number | null>(() => {
    const dueVaccine = vaccines.find((vaccine) => vaccine.status.status === 'due');
    return dueVaccine?.id ?? vaccines[0]?.id ?? null;
  });

  const selectedVaccine = vaccines.find((vaccine) => vaccine.id === selectedVaccineId) ?? null;
  const status = selectedVaccine?.status ?? null;

  const latestScreening = useMemo(() => {
    if (!selectedVaccineId) return null;
    return screenings
      .filter((screening) => screening.vaccine_id === selectedVaccineId)
      .sort((a, b) => b.id - a.id)[0] ?? null;
  }, [screenings, selectedVaccineId]);

  const vaccineDoses = useMemo(() => {
    if (!selectedVaccineId) return [];
    return vaccinations.filter((dose) => dose.vaccine?.id === selectedVaccineId);
  }, [vaccinations, selectedVaccineId]);

  const vaccineAdverseEvents = useMemo(() => {
    if (!selectedVaccineId) return [];
    return adverseEvents.filter(
      (event) => event.vaccine_id === selectedVaccineId || event.vaccine?.id === selectedVaccineId,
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
    router.post(`/vaccination/patients/${patient.id}/series`, { vaccine_id: selectedVaccine.id });
  };

  const openScreening = () => {
    openModal({
      title: t('patients.vaccination.screening'),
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
    if (!selectedVaccine || !status?.series_id || !latestScreening || !selectedVisit) return;

    openModal({
      title: t('patients.vaccination.administerDose', { name: selectedVaccine.name }),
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
      title: t('patients.vaccination.recordExternalDose'),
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
      title: t('patients.vaccination.visitOutcome'),
      content: (
        <OutcomeForm patientId={patient.id} visitId={selectedVisit.id} onClose={closeModal} />
      ),
      config: { maxWidth: '3xl' },
    });
  };

  const openAdverseEvent = () => {
    if (!selectedVisit) return;
    openModal({
      title: t('patients.vaccination.recordAdverseEvent'),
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
      title: t('patients.vaccination.purchasePackage'),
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
    (!latestScreening || !latestScreening.eligible || latestScreening.outcome !== 'eligible');

  const canAdminister =
    status?.status === 'due' &&
    Boolean(latestScreening?.eligible) &&
    latestScreening?.outcome === 'eligible' &&
    Boolean(status.series_id) &&
    Boolean(selectedVisit);

  const canStartSeries =
    Boolean(selectedVaccine) &&
    !status?.series_id &&
    ['no_history', 'interrupted', 'invalid'].includes(status?.status ?? '');

  return (
    <>
      <Head title={t('patients.vaccination.workflowTitle')} />
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Button
              startIcon={<ArrowBack />}
              onClick={() => router.get('/vaccination')}
              variant="text"
            >
              {t('patients.vaccination.backToVaccination')}
            </Button>
            <Box>
              <Typography variant="h6">
                {patient.khmer_first_name} {patient.khmer_last_name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {patient.first_name} {patient.last_name} · {formatDob(patient.date_of_birth)} ·{' '}
                {formatPhoneNumber(patient.phone_number)}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1.5}>
            {selectedVisit && (
              <Button
                variant="outlined"
                startIcon={<AssignmentTurnedIn />}
                onClick={openOutcome}
              >
                {outcome ? t('patients.vaccination.updateOutcome') : t('patients.vaccination.visitOutcome')}
              </Button>
            )}
            {selectedVisit && (
              <Button
                variant="outlined"
                color="warning"
                startIcon={<Science />}
                onClick={openAdverseEvent}
              >
                {t('patients.vaccination.recordAdverseEvent')}
              </Button>
            )}
          </Stack>
        </Stack>

        {!selectedVisit ? (
          <Alert
            severity="info"
            action={
              <Button color="inherit" size="small" onClick={startVisit}>
                {t('patients.vaccination.startVisit')}
              </Button>
            }
          >
            {t('patients.vaccination.noActiveVisit')}
          </Alert>
        ) : (
          <Alert severity={outcome ? 'success' : 'info'}>
            {t('patients.vaccination.visitOpen', { id: selectedVisit.id })} ·{' '}
            {outcome
              ? t(`patients.vaccination.outcomeLabel.${outcome.outcome}`)
              : t('patients.vaccination.noOutcomeYet')}
          </Alert>
        )}

        <Grid container spacing={3}>
          <Grid size={{ lg: 3, xs: 12 }}>
            <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
              <Stack direction="row" spacing={1} sx={{ p: 2, alignItems: 'center' }}>
                <Vaccines color="primary" fontSize="small" />
                <Typography variant="subtitle2">{t('patients.vaccination.vaccines')}</Typography>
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
                      secondary={t('patients.vaccination.doseProgress', {
                        doses_completed: vaccine.status.doses_completed,
                        total_doses: vaccine.status.total_doses,
                      })}
                    />
                    <Chip
                      size="small"
                      color={STATUS_COLORS[vaccine.status.status]}
                      label={t(`patients.vaccination.status.${vaccine.status.status}`)}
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
                  {t('patients.vaccination.selectVaccine')}
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={3}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
                  >
                    <Box>
                      <Typography variant="h6">{selectedVaccine.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedVaccine.description ?? '—'}
                      </Typography>
                    </Box>
                    {canStartSeries && (
                      <Button variant="contained" startIcon={<PlayArrow />} onClick={startSeries}>
                        {t('patients.vaccination.startSeries')}
                      </Button>
                    )}
                  </Stack>
                  <VaccineStatusCard status={status} />
                  {status.status === 'too_early' && status.next_dose_due_date && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      {t('patients.vaccination.tooEarlyMessage', {
                        date: status.next_dose_due_date,
                      })}
                    </Alert>
                  )}
                  {status.status === 'complete' && (
                    <Alert severity="success" sx={{ mt: 2 }}>
                      {t('patients.vaccination.completeMessage')}
                    </Alert>
                  )}
                  {status.status === 'not_eligible' && (
                    <Alert severity="error" sx={{ mt: 2 }}>
                      {t('patients.vaccination.notEligibleMessage')}
                    </Alert>
                  )}
                  {activeSeries?.protocol_note && (
                    <Alert severity="warning" sx={{ mt: 2 }}>
                      {activeSeries.protocol_note}
                    </Alert>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {t('patients.vaccination.coverage')}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedVaccine.package_coverage
                          ? t('patients.vaccination.packageCovered', {
                            package: selectedVaccine.package_coverage.package_name,
                            remaining: selectedVaccine.package_coverage.remaining_doses,
                          })
                          : t('patients.vaccination.noPackageCoverage')}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      startIcon={<LocalPharmacy />}
                      onClick={openPackagePurchase}
                      disabled={packages.length === 0}
                    >
                      {t('patients.vaccination.purchasePackage')}
                    </Button>
                  </Stack>
                  {patientPackages.length > 0 && (
                    <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap' }}>
                      {patientPackages.map((patientPackage) => (
                        <Chip
                          key={patientPackage.id}
                          size="small"
                          color={patientPackage.status === 'active' ? 'success' : 'default'}
                          label={`${patientPackage.package?.name ?? ''} (${patientPackage.status})`}
                        />
                      ))}
                    </Stack>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {t('patients.vaccination.screening')}
                    </Typography>
                    <Button
                      variant="outlined"
                      startIcon={<AssignmentTurnedIn />}
                      onClick={openScreening}
                    >
                      {latestScreening
                        ? t('patients.vaccination.updateScreening')
                        : t('patients.vaccination.startScreening')}
                    </Button>
                  </Stack>
                  {latestScreening ? (
                    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
                      <Chip
                        size="small"
                        color={latestScreening.eligible ? 'success' : 'error'}
                        label={
                          latestScreening.eligible
                            ? t('patients.vaccination.eligible')
                            : t('patients.vaccination.notEligible')
                        }
                      />
                      <Chip size="small" label={t(`patients.vaccination.screeningOutcomeLabel.${latestScreening.outcome}`)} />
                      <Chip
                        size="small"
                        variant="outlined"
                        label={
                          latestScreening.consent_given
                            ? t('patients.vaccination.consentGiven')
                            : t('patients.vaccination.consentMissing')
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
                      {t('patients.vaccination.noScreening')}
                    </Typography>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Stack
                    direction="row"
                    sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      {t('patients.vaccination.administration')}
                    </Typography>
                    <Stack direction="row" spacing={1.5}>
                      <Button variant="outlined" onClick={openExternalDose}>
                        {t('patients.vaccination.recordExternalDose')}
                      </Button>
                      <Button
                        variant="contained"
                        startIcon={<Vaccines />}
                        onClick={openAdminister}
                        disabled={!canAdminister || selectedVaccine.usable_lots.length === 0}
                      >
                        {t('patients.vaccination.administer')}
                      </Button>
                    </Stack>
                  </Stack>
                  {needsScreening && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      {t('patients.vaccination.screeningRequired')}
                    </Alert>
                  )}
                  {canAdminister && selectedVaccine.usable_lots.length === 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                      {t('patients.vaccination.noUsableLots')}
                    </Alert>
                  )}
                  {vaccineDoses.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {t('patients.vaccination.noDoses')}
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
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {t('patients.vaccination.doseLabel', { dose_number: dose.dose_number })} ·{' '}
                              {formatDate(dose.administered_date)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {dose.source === 'external'
                                ? t('patients.vaccination.externalDoseFrom', {
                                  facility: dose.source_facility ?? '—',
                                })
                                : t('patients.vaccination.clinicDose', {
                                  lot: dose.lot?.lot_number ?? '—',
                                })}
                              {dose.fee > 0 ? ` · $${Number(dose.fee).toFixed(2)}` : ''}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={1}>
                            {dose.covered_by_package && (
                              <Chip
                                size="small"
                                color="success"
                                label={t('patients.vaccination.package')}
                              />
                            )}
                            {dose.source === 'external' && (
                              <Chip
                                size="small"
                                variant="outlined"
                                label={t('patients.vaccination.external')}
                              />
                            )}
                          </Stack>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Paper>

                <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                    {t('patients.vaccination.adverseEvents')}
                  </Typography>
                  {vaccineAdverseEvents.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      {t('patients.vaccination.noAdverseEvents')}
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
