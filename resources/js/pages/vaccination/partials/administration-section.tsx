import { Vaccines } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IPatientVaccination,
  IVaccinationScreening,
  IVaccinationWorkflowVaccine,
} from '@/interfaces';
import { formatVaccinationDate, formatPrice } from '@/utils/format';

import AdministerDoseForm from './administer-dose-form';
import ExternalDoseForm from './external-dose-form';

type Props = {
  patientId: number;
  visitId: number | null;
  vaccine: IVaccinationWorkflowVaccine;
  screening: IVaccinationScreening | null;
  doses: IPatientVaccination[];
};

const getDoseSource = (dose: IPatientVaccination) =>
  dose.source === 'external'
    ? `External — ${dose.source_facility ?? '—'}`
    : `Clinic — lot ${dose.lot?.lot_number ?? '—'}`;

const AdministrationSection = ({
  patientId,
  visitId,
  vaccine,
  screening,
  doses,
}: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const { status } = vaccine;
  const hasUsableLots = vaccine.usable_lots.length > 0;
  const needsScreening =
    status.status === 'due' &&
    (!screening || !screening.eligible || screening.outcome !== 'eligible');
  const canAdminister =
    status.status === 'due' &&
    Boolean(screening?.eligible) &&
    screening?.outcome === 'eligible' &&
    Boolean(status.series_id) &&
    Boolean(visitId);

  const openAdministerDose = () => {
    if (!status.series_id || !screening || !visitId) return;

    openModal({
      title: `Administer ${vaccine.name}`,
      content: (
        <AdministerDoseForm
          patientId={patientId}
          visitId={visitId}
          vaccine={vaccine}
          seriesId={status.series_id}
          screeningId={screening.id}
        />
      ),
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };

  const openExternalDose = () => {
    openModal({
      title: 'Record external dose',
      content: (
        <ExternalDoseForm
          patientId={patientId}
          visitId={visitId}
          vaccine={vaccine}
        />
      ),
      config: { preventClickAway: true, maxWidth: '3xl' },
    });
  };

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Administration
        </Typography>
        {can('create_vaccination') && (
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" onClick={openExternalDose}>
              Record external dose
            </Button>
            <Button
              variant="contained"
              startIcon={<Vaccines />}
              onClick={openAdministerDose}
              disabled={!canAdminister || !hasUsableLots}
            >
              Administer dose
            </Button>
          </Stack>
        )}
      </Stack>
      {needsScreening && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Complete an eligible screening and record consent before
          administering.
        </Alert>
      )}
      {canAdminister && !hasUsableLots && (
        <Alert severity="error" sx={{ mb: 2 }}>
          No usable vaccine lots. Receive a lot first.
        </Alert>
      )}
      {doses.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No doses recorded for this vaccine.
        </Typography>
      ) : (
        <Stack spacing={1.5}>
          {doses.map((dose) => (
            <Stack
              key={dose.id}
              direction="row"
              spacing={2}
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: 1,
                borderColor: 'divider',
                pb: 1,
              }}
            >
              <Box>
                <Typography
                  variant="body2"
                  sx={{ display: 'flex', gap: 0.5, fontWeight: 500 }}
                >
                  <span>{`Dose ${dose.dose_number}`}</span>
                  <span>· {formatVaccinationDate(dose.administered_date)}</span>
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {getDoseSource(dose)}
                  {dose.fee > 0 && ` · ${formatPrice(dose.fee)}`}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1}>
                {dose.covered_by_package && (
                  <Chip size="small" color="success" label="Package" />
                )}
                {dose.source === 'external' && (
                  <Chip size="small" variant="outlined" label="External" />
                )}
              </Stack>
            </Stack>
          ))}
        </Stack>
      )}
    </Paper>
  );
};

export default AdministrationSection;
