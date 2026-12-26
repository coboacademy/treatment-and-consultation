import { router, useHttp } from '@inertiajs/react';
import { CheckBox, CheckBoxOutlineBlank, Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  DialogActions,
  DialogContent,
  Stack,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import DateTimeField from '@/components/forms/date-time';
import MultiAutocomplete from '@/components/forms/multi-autocomplete';
import Textarea from '@/components/forms/textarea';
import { useModal } from '@/components/ui/modal';
import type {
  IDiagnosticTestAutocomplete,
  IParaClinicRequest,
  IParaClinicRequestFormData,
} from '@/interfaces';
import { formatPrice } from '@/utils/format';
import { setServerErrors } from '@/utils/server-errors';

import DiagnosisField from './diagnosis-field';
import { fetchParaClinicRequest } from './fetch-para-clinic-request';
import InvoicedTests from './invoiced-tests';
import { REQUEST_DATE_VALUE_FORMAT } from './request-date';

type Props = {
  requestId?: number;
  patientId: number;
  visitId?: number | null;
  consultationDiagnoses?: string[];
};

const getDefaultParaClinicValues = (
  request?: IParaClinicRequest,
): IParaClinicRequestFormData => ({
  request_date: request?.request_date ?? dayjs().format(REQUEST_DATE_VALUE_FORMAT),
  clinical_reason: request?.clinical_reason ?? '',
  provisional_diagnosis: request?.provisional_diagnosis ?? '',
  notes: request?.notes ?? '',
  diagnostic_test_ids:
    request?.tests
      .map((test) => test.diagnostic_test_id)
      .filter((testId) => testId !== null) ?? [],
});

const getTestLabel = ({ label, price }: IDiagnosticTestAutocomplete) =>
  `${label} ${formatPrice(price)}`;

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
  const [request, setRequest] = useState<IParaClinicRequest | null>(null);
  const [diagnosticTests, setDiagnosticTests] = useState<
    IDiagnosticTestAutocomplete[]
  >([]);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<IParaClinicRequestFormData>({
    defaultValues: getDefaultParaClinicValues(),
  });

  useEffect(() => {
    get(route('autocomplete', { model: 'DiagnosticTest', all: true }), {
      onSuccess: (response) => {
        setDiagnosticTests(response as IDiagnosticTestAutocomplete[]);
      },
    });
  }, [get]);

  useEffect(() => {
    if (!requestId || loadState !== 'loading') {
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    fetchParaClinicRequest(requestId, signal)
      .then((loadedRequest) => {
        if (signal.aborted) {
          return;
        }

        setRequest(loadedRequest);
        reset(getDefaultParaClinicValues(loadedRequest));
        setLoadState('ready');
      })
      .catch(() => {
        if (!signal.aborted) {
          setLoadState('failed');
        }
      });

    return () => controller.abort();
  }, [requestId, reset, loadState]);

  const invoiceLock = request?.invoice_lock;
  const selectedTestIds = useWatch({ control, name: 'diagnostic_test_ids' });
  const totalFee = diagnosticTests
    .filter(({ value }) => selectedTestIds.includes(value))
    .reduce((sum, { price }) => sum + price, 0);

  const onSubmit = handleSubmit((data) => {
    const { diagnostic_test_ids, ...details } = data;
    const payload = {
      ...details,
      patient_id: request?.patient_id ?? patientId,
      visit_id: request ? request.visit_id : (visitId ?? null),
      ...(invoiceLock ? {} : { tests: diagnostic_test_ids }),
    };
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => {
        closeModal();
        router.reload({ only: ['paraClinicRequests'] });
      },
      onError: ({ tests, ...otherErrors }: Record<string, string>) => {
        setServerErrors(
          tests ? { ...otherErrors, diagnostic_test_ids: tests } : otherErrors,
          data,
          setError,
        );
      },
      onFinish: () => setIsProcessing(false),
    };

    if (requestId) {
      router.put(
        route('para-clinic-requests.update', requestId),
        payload,
        visitOptions,
      );

      return;
    }

    router.post(route('para-clinic-requests.store'), payload, visitOptions);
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
    <Box component="form" onSubmit={onSubmit} noValidate>
      <DialogContent dividers>
        <Stack spacing={3}>
          {errors.root?.message && (
            <Alert severity="error">{errors.root.message}</Alert>
          )}
          <Typography variant="h6">General Information</Typography>
          <DateTimeField
            control={control}
            name="request_date"
            label="Request Date & Time"
            valueFormat={REQUEST_DATE_VALUE_FORMAT}
            rules={{ required: 'Request date is required' }}
          />
          <DiagnosisField control={control} options={consultationDiagnoses} />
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
          {request && invoiceLock ? (
            <InvoicedTests request={request} message={invoiceLock} />
          ) : (
            <>
              <MultiAutocomplete
                control={control}
                name="diagnostic_test_ids"
                label="Diagnostic Tests"
                options={diagnosticTests}
                rules={{ required: 'Please select at least one test' }}
                renderOption={({ key, ...optionProps }, test, { selected }) => {
                  const SelectionIcon = selected
                    ? CheckBox
                    : CheckBoxOutlineBlank;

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
                      {getTestLabel(test)}
                    </li>
                  );
                }}
                getOptionLabel={getTestLabel}
              />
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Total: {formatPrice(totalFee)}
              </Typography>
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={() => closeModal()}
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
          disabled={isProcessing}
        >
          {requestId ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default ParaClinicForm;
