import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Add, Close, RemoveCircleOutlined } from '@mui/icons-material';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { text } from '@/text';
import Input from '@/components/form/input';
import Select from '@/components/form/select';
import type { CourseAction, ScheduleType, VaccineOption } from './types';
type Props = {
  patientId: number;
  vaccines: VaccineOption[];
  action: CourseAction;
  onClose: () => void;
};
type FormData = {
  vaccineId: number | '';
  route: string;
  dates: {
    date: string;
  }[];
  administered: string;
  note: string;
};
const CourseDialog = ({ patientId, vaccines, action, onClose }: Props) => {
  const t = text;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { control, handleSubmit } = useForm<FormData>({
    defaultValues: {
      vaccineId: '',
      route: '',
      dates: [{ date: '' }],
      administered: '',
      note: '',
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'dates' });
  const [mode, setMode] = useState<ScheduleType>('standard');
  const vaccineId = useWatch({ control, name: 'vaccineId' });
  const selected = vaccines.find((vaccine) => vaccine.id === vaccineId);
  const standard = mode === 'standard';
  const cannotAdd =
    action.kind === 'add' &&
    (!selected || (standard && !selected.dates.length));
  const required = { required: 'This field is required' };
  const titles = {
    add: 'add',
    record: 'administeredDose',
    close: 'closeTitle',
    waive: 'waiveTitle',
  };
  const confirmLabels = {
    add: 'vaccineCourses.add',
    record: 'common.save',
    close: 'vaccineCourses.closeCourse',
    waive: 'vaccineCourses.waive',
  };
  const submit = (data: FormData) => {
    if (saving || cannotAdd) return;
    setError('');
    setSaving(true);
    const url = `/patients/${patientId}/vaccine-courses`;
    const options = {
      preserveScroll: true,
      preserveState: true,
      only: [
        'vaccineCourses',
        'vaccineOptions',
        'medicalHistory',
        'errors',
        'flash',
      ],
      onSuccess: onClose,
      onError: (errors: Record<string, string>) =>
        setError(t(Object.values(errors)[0])),
      onFinish: () => setSaving(false),
    };
    if (action.kind === 'add') {
      router.post(
        url,
        {
          vaccine_id: data.vaccineId,
          schedule_type: mode,
          route: data.route,
          dates: standard
            ? selected?.dates
            : data.dates.map((item) => item.date),
        },
        options,
      );
    } else {
      router.patch(
        `${url}/${action.course.id}`,
        {
          action: action.kind,
          dose: action.dose.id,
          administered: data.administered,
          note: data.note,
        },
        options,
      );
    }
  };
  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      onClose={saving ? undefined : onClose}
      aria-labelledby="course-dialog-title"
      slotProps={{ paper: { sx: { borderRadius: '10px', maxWidth: 540 } } }}
    >
      <DialogTitle
        id="course-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 17,
          fontWeight: 600,
        }}
      >
        {t(`vaccineCourses.${titles[action.kind]}`)}
        <IconButton
          disabled={saving}
          onClick={onClose}
          aria-label={'Close'}
          size="small"
        >
          <Close fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack
          id="course-form"
          component="form"
          noValidate
          onSubmit={handleSubmit(submit)}
          sx={{ gap: 2.5, py: 1 }}
        >
          {error && <Alert severity="error">{error}</Alert>}
          {action.kind === 'add' ? (
            <>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={mode}
                aria-label={'Schedule type'}
                onChange={(_, value: ScheduleType | null) => {
                  if (value) {
                    setMode(value);
                    setError('');
                  }
                }}
                sx={{
                  '& .MuiToggleButton-root': { textTransform: 'none' },
                  '& .Mui-selected, & .Mui-selected:hover': {
                    bgcolor: '#006963',
                    color: 'white',
                  },
                }}
              >
                <ToggleButton value="standard">{'Standard'}</ToggleButton>
                <ToggleButton value="custom">{'Custom'}</ToggleButton>
              </ToggleButtonGroup>
              <Select
                control={control}
                name="vaccineId"
                variant="outlined"
                label={'Vaccine name'}
                rules={required}
                options={vaccines.map(({ id, name }) => ({
                  value: id,
                  label: name,
                }))}
              />
              {!vaccines.length && (
                <Alert severity="info">
                  {'Add a vaccine in Vaccines before creating a schedule.'}
                </Alert>
              )}
              <Input
                control={control}
                name="route"
                variant="outlined"
                label={'Route of administration'}
                slotProps={{ htmlInput: { maxLength: 50 } }}
              />
              {standard ? (
                selected &&
                (selected.dates.length ? (
                  <Stack
                    role="list"
                    aria-label={'Scheduled date'}
                    sx={{
                      border: '1px solid #d7dee7',
                      borderRadius: 2,
                      overflow: 'hidden',
                    }}
                  >
                    {selected.dates.map((date, index) => (
                      <Stack
                        role="listitem"
                        key={index}
                        direction="row"
                        sx={{
                          justifyContent: 'space-between',
                          px: 2,
                          py: 1.25,
                          bgcolor: index % 2 ? 'white' : '#f6faf9',
                        }}
                      >
                        <Typography variant="body2">
                          {'Dose {{number}}'.replace(
                            '{{number}}',
                            String(index + 1),
                          )}
                        </Typography>
                        <Typography
                          component="time"
                          dateTime={date}
                          variant="body2"
                          sx={{ fontWeight: 600, color: '#006963' }}
                        >
                          {date}
                        </Typography>
                      </Stack>
                    ))}
                  </Stack>
                ) : (
                  <Alert severity="warning">
                    {
                      'No standard schedule matches this patient’s age. Check the vaccine rules or choose Custom.'
                    }
                  </Alert>
                ))
              ) : (
                <>
                  {fields.map((field, index) => (
                    <Stack
                      key={field.id}
                      direction="row"
                      sx={{ alignItems: 'center', gap: 1 }}
                    >
                      <Input
                        control={control}
                        name={`dates.${index}.date`}
                        variant="outlined"
                        label={'Dose {{number}} scheduled date'.replace(
                          '{{number}}',
                          String(index + 1),
                        )}
                        rules={required}
                        slotProps={{
                          htmlInput: { type: 'date' },
                          inputLabel: { shrink: true },
                        }}
                      />
                      {fields.length > 1 && (
                        <IconButton
                          onClick={() => remove(index)}
                          aria-label={'Remove dose {{number}}'.replace(
                            '{{number}}',
                            String(index + 1),
                          )}
                        >
                          <RemoveCircleOutlined />
                        </IconButton>
                      )}
                    </Stack>
                  ))}
                  <Button
                    sx={{ alignSelf: 'flex-start' }}
                    disabled={fields.length >= 100}
                    startIcon={<Add />}
                    onClick={() => append({ date: '' })}
                  >
                    {'Add dose'}
                  </Button>
                </>
              )}
            </>
          ) : (
            <>
              <Typography
                sx={{ fontSize: 14, fontWeight: 500, overflowWrap: 'anywhere' }}
              >
                {action.course.name}
                {action.kind !== 'close' &&
                  ' · ' +
                    'Dose {{number}}'.replace(
                      '{{number}}',
                      String(action.dose.number),
                    )}
              </Typography>
              {action.kind === 'record' ? (
                <Input
                  control={control}
                  name="administered"
                  label={'Administered date'}
                  variant="outlined"
                  rules={required}
                  slotProps={{
                    htmlInput: { type: 'date' },
                    inputLabel: { shrink: true },
                  }}
                />
              ) : (
                <Typography variant="body2">
                  {t(
                    action.kind === 'close'
                      ? 'vaccineCourses.closeHelp'
                      : 'vaccineCourses.waiveHelp',
                  )}
                </Typography>
              )}
              {action.kind !== 'close' && (
                <Input
                  multiline
                  rows={4}
                  control={control}
                  name="note"
                  variant="outlined"
                  label={'Note'}
                  slotProps={{ htmlInput: { maxLength: 2000 } }}
                />
              )}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button
          variant="outlined"
          color="inherit"
          disabled={saving}
          onClick={onClose}
        >
          {'Cancel'}
        </Button>
        <Button
          type="submit"
          form="course-form"
          variant="contained"
          disableElevation
          disabled={saving || cannotAdd}
          color={action.kind === 'close' ? 'error' : 'primary'}
          sx={
            action.kind === 'close'
              ? undefined
              : { bgcolor: '#006963', '&:hover': { bgcolor: '#005650' } }
          }
        >
          {t(confirmLabels[action.kind])}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
export default CourseDialog;
