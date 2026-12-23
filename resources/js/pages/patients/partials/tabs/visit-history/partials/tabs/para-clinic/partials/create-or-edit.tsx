import { useForm } from 'react-hook-form';
import dayjs from 'dayjs';
import { useState, useEffect } from 'react';
import { router, useHttp } from '@inertiajs/react';
import {
  Alert,
  Autocomplete,
  Button,
  DialogActions,
  DialogContent,
  Stack,
  TextField,
  Typography,
  CircularProgress,
} from '@mui/material';
import { CheckBoxOutlineBlank, CheckBox, Save } from '@mui/icons-material';

import MultiAutocomplete from '@/components/forms/multi-autocomplete';
import Textarea from '@/components/forms/textarea';
import {
  type IParaClinicRequest,
  type IParaClinicRequestTest,
  type IDiagnosticTestAutocomplete,
} from '@/interfaces';
import { useToast } from '@/components/ui/toast';
import DateTimeField from '@/components/forms/date-time';
import { useModal } from '@/components/ui/modal';

type FormData = {
  patient_id: number | null;
  visit_id: number | null;
  request_date: string;
  clinical_reason: string | null;
  provisional_diagnosis: string | null;
  notes: string | null;
  diagnostic_test_ids: number[];
};
type Props = {
  requestId?: number;
  patientId: number;
  visitId?: number | null;
  consultationDiagnoses?: string[];
};
const ParaClinicForm = ({
  requestId,
  patientId,
  visitId,
  consultationDiagnoses = [],
}: Props) => {
  const { closeModal } = useModal();
  const { get } = useHttp();
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'failed'>(
    requestId ? 'loading' : 'ready',
  );
  const [diagnosisTests, setDiagnosisTests] = useState<
    IDiagnosticTestAutocomplete[]
  >([]);
  const { toast } = useToast();
  const { control, handleSubmit, watch, setValue, reset } = useForm<FormData>({
    defaultValues: {
      patient_id: patientId,
      visit_id: visitId ?? null,
      request_date: dayjs().format('DD-MM-YYYY HH:mm'),
      clinical_reason: '',
      provisional_diagnosis: '',
      notes: '',
      diagnostic_test_ids: [],
    },
  });
  useEffect(() => {
    get('/autocomplete/DiagnosticTest?all=true', {
      onSuccess: (response) => {
        setDiagnosisTests(response as IDiagnosticTestAutocomplete[]);
      },
    });
  }, [get]);
  useEffect(() => {
    if (!requestId || loadState !== 'loading') {
      return;
    }

    const controller = new AbortController();
    fetch(route('para-clinic-requests.show', requestId), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load the request.');
        }

        return response.json();
      })
      .then((data: IParaClinicRequest) => {
        if (controller.signal.aborted) {
          return;
        }

        const savedTestIds = data.tests
          .filter(
            (
              test,
            ): test is IParaClinicRequestTest & {
              diagnostic_test_id: number;
            } => test.diagnostic_test_id != null,
          )
          .map((test) => test.diagnostic_test_id);
        reset({
          patient_id: data.patient_id ?? patientId,
          visit_id: data.visit_id,
          request_date: data.request_date,
          clinical_reason: data.clinical_reason,
          provisional_diagnosis: data.provisional_diagnosis,
          notes: data.notes,
          diagnostic_test_ids: savedTestIds,
        });
        setLoadState('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadState('failed');
        }
      });

    return () => controller.abort();
  }, [requestId, patientId, reset, loadState]);
  const diagnosticTestIds = watch('diagnostic_test_ids');
  const totalFee = diagnosticTestIds.reduce((sum, id) => {
    const test = diagnosisTests.find((t) => t.value === id);

    return sum + (test?.price ?? 0);
  }, 0);
  const onSubmit = handleSubmit((data) => {
    const payload = {
      ...data,
      tests: data.diagnostic_test_ids,
    };
    setIsProcessing(true);
    const options = {
      onSuccess: () => {
        closeModal();
        router.reload({ only: ['paraClinicRequests'] });
      },
      onError: (errors: Record<string, string | string[]>) => {
        const msg = Object.values(errors).flat().join(', ');
        toast(msg || 'Failed to save request.', { variant: 'error' });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (requestId) {
      router.put(
        route('para-clinic-requests.update', requestId),
        payload,
        options,
      );

      return;
    }

    router.post(route('para-clinic-requests.store'), payload, options);
  });

  if (loadState === 'failed') {
    return (
      <DialogContent dividers>
        <Alert
          severity="error"
          action={<Button onClick={() => setLoadState('loading')}>Retry</Button>}
        >
          Failed to load the request.
        </Alert>
      </DialogContent>
    );
  }

  if (loadState === 'loading') {
    return (
      <DialogContent dividers>
        <Stack sx={{ alignItems: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Stack>
      </DialogContent>
    );
  }

  return (
    <>
      <DialogContent dividers>
        <Stack spacing={3}>
          <Typography variant="h6">General Information</Typography>
          <DateTimeField
            control={control}
            name="request_date"
            label="Request Date & Time"
            rules={{ required: 'Request date is required' }}
          />
          <Autocomplete
            freeSolo
            options={consultationDiagnoses}
            value={watch('provisional_diagnosis') ?? ''}
            onChange={(_, newValue) =>
              setValue('provisional_diagnosis', newValue ?? '')
            }
            onInputChange={(_, newInputValue) =>
              setValue('provisional_diagnosis', newInputValue)
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Diagnosis"
                placeholder="Enter diagnosis"
                variant="standard"
                fullWidth
              />
            )}
          />
          <Textarea
            label="Clinical Reason"
            control={control}
            name="clinical_reason"
            placeholder="Enter clinical reason"
          />
          <Textarea
            label="Notes"
            control={control}
            name="notes"
            placeholder="Enter any additional notes"
          />
          <MultiAutocomplete
            control={control}
            name="diagnostic_test_ids"
            label="Diagnostic Tests"
            options={diagnosisTests}
            rules={{ required: 'Please select at least one test' }}
            renderOption={({ key, ...optionProps }, test, { selected }) => {
              const SelectionIcon = selected ? CheckBox : CheckBoxOutlineBlank;

              return (
                <li key={key} {...optionProps}>
                  <SelectionIcon
                    fontSize="small"
                    sx={{
                      mr: 1,
                      p: 1,
                      boxSizing: 'content-box',
                    }}
                  />
                  {test.label} ${test.price.toFixed(2)}
                </li>
              );
            }}
            getOptionLabel={(option: IDiagnosticTestAutocomplete) => {
              return `${option.label} $${option.price.toFixed(2)}`;
            }}
          />
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            {`Total: $${totalFee.toFixed(2)}`}
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={closeModal}
          type="button"
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
          onClick={onSubmit}
          disabled={isProcessing}
        >
          {requestId ? 'Update' : 'Submit'}
        </Button>
      </DialogActions>
    </>
  );
};

export default ParaClinicForm;
