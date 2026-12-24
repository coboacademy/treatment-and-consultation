import { router } from '@inertiajs/react';
import { Save } from '@mui/icons-material';
import {
  Alert,
  Box,
  DialogActions,
  DialogContent,
  Grid,
  Button,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type Path } from 'react-hook-form';

import Autocomplete from '@/components/forms/autocomplete';
import DateInput from '@/components/forms/date';
import Input from '@/components/forms/input';
import Select from '@/components/forms/select';
import { useModal } from '@/components/ui/modal';
import type { IGazetteer, IPatient, IPatientFormData } from '@/interfaces';
import { getGazetteerInfo } from '@/utils/helpers';

type Props = {
  patient?: IPatient;
};

const BLOOD_GROUPS = [
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' },
];

const getDefaultPatientValues = (patient?: IPatient): IPatientFormData => {
  if (!patient) {
    return {
      khmer_first_name: '',
      khmer_last_name: '',
      first_name: '',
      last_name: '',
      date_of_birth: '',
      address: null,
      province_code: null,
      district_code: null,
      commune_code: null,
      village_code: null,
      blood_group: null,
      phone_number: '',
      gender: 'male',
      allergy: '',
      national_id: '',
    };
  }

  const patientAddressCodes = patient.address
    ? getGazetteerInfo(patient.address)
    : null;

  return {
    khmer_first_name: patient.khmer_first_name,
    khmer_last_name: patient.khmer_last_name,
    first_name: patient.first_name,
    last_name: patient.last_name,
    date_of_birth: patient.date_of_birth,
    address: patient.address,
    province_code: patientAddressCodes?.province
      ? Number(patientAddressCodes.province)
      : null,
    district_code: patientAddressCodes?.district
      ? Number(patientAddressCodes.district)
      : null,
    commune_code: patientAddressCodes?.commune
      ? Number(patientAddressCodes.commune)
      : null,
    village_code: patientAddressCodes?.village
      ? Number(patientAddressCodes.village)
      : null,
    blood_group: patient.blood_group,
    phone_number: patient.phone_number,
    gender: patient.gender,
    allergy: patient.allergy,
    national_id: patient.national_id,
  };
};

const fetchGazetteers = async (
  endpoint: string,
  signal?: AbortSignal,
): Promise<IGazetteer[]> => {
  const response = await fetch(endpoint, { signal });

  if (!response.ok) {
    throw new Error(`Failed to load ${endpoint}`);
  }

  const payload = (await response.json()) as { data?: IGazetteer[] };

  return payload.data ?? [];
};

const useGazetteerOptions = (endpoint: string | null) => {
  const [result, setResult] = useState<{
    endpoint: string;
    items: IGazetteer[];
  }>();

  useEffect(() => {
    if (!endpoint) {
      return;
    }

    const controller = new AbortController();

    void fetchGazetteers(endpoint, controller.signal)
      .catch(() => [])
      .then((items) => {
        if (!controller.signal.aborted) {
          setResult({ endpoint, items });
        }
      });

    return () => controller.abort();
  }, [endpoint]);

  if (result?.endpoint !== endpoint) {
    return [];
  }

  return result.items.map(({ code, name_in_khmer }) => ({
    value: code,
    label: name_in_khmer,
  }));
};

const PatientForm = ({ patient }: Props) => {
  const { closeModal } = useModal();
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<IPatientFormData>({
    defaultValues: getDefaultPatientValues(patient),
  });
  const [provinceCode, districtCode, communeCode] = useWatch({
    control,
    name: ['province_code', 'district_code', 'commune_code'],
  });
  const provinces = useGazetteerOptions(route('gazetteers.provinces'));
  const districts = useGazetteerOptions(
    provinceCode ? route('gazetteers.districts', provinceCode) : null,
  );
  const communes = useGazetteerOptions(
    districtCode ? route('gazetteers.communes', districtCode) : null,
  );
  const villages = useGazetteerOptions(
    communeCode ? route('gazetteers.villages', communeCode) : null,
  );

  const onSubmit = handleSubmit((data) => {
    const payload = { ...data, address: data.village_code ?? data.address };
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => closeModal(),
      onError: (messages: Record<string, string>) => {
        Object.entries(messages).forEach(([field, message]) => {
          const name =
            field !== 'address' && Object.keys(data).includes(field)
              ? (field as Path<IPatientFormData>)
              : 'root';

          setError(name, { type: 'server', message });
        });
      },
      onFinish: () => setIsProcessing(false),
    };

    if (patient) {
      router.put(route('patients.update', patient.id), payload, visitOptions);

      return;
    }

    router.post(route('patients.store'), payload, visitOptions);
  });

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <DialogContent dividers>
        {errors.root?.message && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {errors.root.message}
          </Alert>
        )}
        <Typography variant="h6" sx={{ mb: 3 }}>
          General Information
        </Typography>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="khmer_first_name"
              label="Khmer First Name"
              slotProps={{ htmlInput: { spellCheck: false } }}
              rules={{
                required: 'This field is required',
                pattern: {
                  value: /^[\u1780-\u17FF\s]+$/,
                  message: 'Only Khmer characters allowed',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="khmer_last_name"
              label="Khmer Last Name"
              slotProps={{ htmlInput: { spellCheck: false } }}
              rules={{
                required: 'This field is required',
                pattern: {
                  value: /^[\u1780-\u17FF\s]+$/,
                  message: 'Only Khmer characters allowed',
                },
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="first_name"
              label="First Name"
              slotProps={{ htmlInput: { spellCheck: false } }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="last_name"
              label="Last Name"
              slotProps={{ htmlInput: { spellCheck: false } }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <DateInput
              control={control}
              name="date_of_birth"
              label="Date of Birth"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input
              control={control}
              name="phone_number"
              label="Phone Number"
              rules={{ required: 'This field is required' }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="gender"
              label="Gender"
              rules={{ required: 'This field is required' }}
              options={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Select
              control={control}
              name="blood_group"
              label="Blood Group"
              options={BLOOD_GROUPS}
              clearable
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Input control={control} name="national_id" label="National ID" />
          </Grid>
          <Grid size={{ md: 12 }}>
            <Input control={control} name="allergy" label="Allergy" />
          </Grid>
        </Grid>
        <Typography variant="h6" sx={{ my: 3 }}>
          Address
        </Typography>
        <Grid container spacing={3}>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="province_code"
              label="Province"
              options={provinces}
              onChange={() => {
                setValue('district_code', null);
                setValue('commune_code', null);
                setValue('village_code', null);
                setValue('address', null);
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="district_code"
              label="District"
              options={districts}
              disabled={!provinceCode}
              onChange={() => {
                setValue('commune_code', null);
                setValue('village_code', null);
                setValue('address', null);
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="commune_code"
              label="Commune"
              options={communes}
              disabled={!districtCode}
              onChange={() => {
                setValue('village_code', null);
                setValue('address', null);
              }}
            />
          </Grid>
          <Grid size={{ md: 6 }}>
            <Autocomplete
              control={control}
              name="village_code"
              label="Village"
              options={villages}
              disabled={!communeCode}
              onChange={(option) => {
                setValue('address', option?.value ?? null);
              }}
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button
          type="button"
          onClick={closeModal}
          variant="outlined"
          color="secondary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isProcessing}
          variant="contained"
          startIcon={<Save sx={{ fontSize: 16 }} />}
        >
          {patient ? 'Save' : 'Create'}
        </Button>
      </DialogActions>
    </Box>
  );
};

export default PatientForm;
