import { Add, Delete } from '@mui/icons-material';
import {
  Box,
  Button,
  FormHelperText,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  useFieldArray,
  useFormState,
  useWatch,
  type Control,
} from 'react-hook-form';

import Select from '@/components/forms/select';
import type { IVaccineFormData } from '@/interfaces';
import { getScheduleDays } from './age-rule-text';
import { getDefaultDoseRuleValues } from './default-values';
import { validateWholeNumber } from './validation';
import ValueWithUnit from './value-with-unit';

type Props = {
  control: Control<IVaccineFormData>;
  ageRuleIndex: number;
};

const INTERVAL_STARTS = [
  { value: 'previous', label: 'Previous dose' },
  { value: 'first', label: 'First dose' },
];

const DoseRules = ({ control, ageRuleIndex }: Props) => {
  const name = `age_rules.${ageRuleIndex}.dose_rules` as const;
  const { fields, append, remove } = useFieldArray({
    control,
    name,
    rules: { required: 'Add at least one dose' },
  });
  const { errors } = useFormState({ control });
  const doseRules = useWatch({ control, name }) ?? [];
  const scheduleDays = getScheduleDays(doseRules);
  const listError = errors.age_rules?.[ageRuleIndex]?.dose_rules;
  const listErrorMessage = listError?.root?.message ?? listError?.message;

  return (
    <Stack spacing={2}>
      {fields.length > 0 && (
        <TableContainer
          sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
        >
          <Table
            aria-label="Doses"
            sx={{
              minWidth: 600,
              tableLayout: 'fixed',
              '& td': { verticalAlign: 'top' },
              '& tbody tr:last-child td': { borderBottom: 0 },
            }}
          >
            <TableHead sx={{ bgcolor: 'grey.100' }}>
              <TableRow>
                <TableCell sx={{ width: 90 }}>Dose</TableCell>
                <TableCell>Interval</TableCell>
                <TableCell sx={{ width: 200 }}>Count From</TableCell>
                <TableCell sx={{ width: 80 }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fields.map((field, doseRuleIndex) => {
                const title = `Dose ${doseRuleIndex + 1}`;
                const isFirstDose = doseRuleIndex === 0;
                const canChooseStart = doseRuleIndex > 1;

                return (
                  <TableRow key={field.id}>
                    <TableCell>
                      <Box sx={{ py: 1, fontWeight: 500 }}>{title}</Box>
                    </TableCell>
                    {isFirstDose ? (
                      <TableCell colSpan={2}>
                        <Box sx={{ py: 1, color: 'text.secondary' }}>
                          Start of schedule
                        </Box>
                      </TableCell>
                    ) : (
                      <>
                        <TableCell>
                          <ValueWithUnit
                            control={control}
                            label={`${title} interval`}
                            hideLabel
                            name={`${name}.${doseRuleIndex}.interval`}
                            rules={{
                              required: 'This field is required',
                              min: {
                                value: 1,
                                message: 'Interval must be at least 1',
                              },
                              validate: validateWholeNumber('Interval'),
                            }}
                            unitName={`${name}.${doseRuleIndex}.interval_unit`}
                            unitRules={{ required: 'Select a unit' }}
                          />
                        </TableCell>
                        <TableCell>
                          {canChooseStart ? (
                            <Select
                              control={control}
                              name={`${name}.${doseRuleIndex}.interval_from`}
                              rules={{ required: 'This field is required' }}
                              options={INTERVAL_STARTS}
                              slotProps={{
                                htmlInput: {
                                  'aria-label': `${title} count from`,
                                },
                              }}
                            />
                          ) : (
                            <Box sx={{ py: 1, color: 'text.secondary' }}>
                              After dose 1
                            </Box>
                          )}
                        </TableCell>
                      </>
                    )}
                    <TableCell>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Remove ${title}`}
                        onClick={() => remove(doseRuleIndex)}
                        sx={{ mt: 0.5 }}
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {listErrorMessage && (
        <FormHelperText error>{listErrorMessage}</FormHelperText>
      )}
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Button
          type="button"
          variant="outlined"
          size="small"
          startIcon={<Add sx={{ fontSize: 16 }} />}
          onClick={() => append(getDefaultDoseRuleValues())}
        >
          Add Dose
        </Button>
        {doseRules.length > 0 && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {scheduleDays
              ? `Schedule: ${scheduleDays.map((day) => `day ${day}`).join(', ')}`
              : 'Fill in every interval to see the schedule'}
          </Typography>
        )}
      </Stack>
    </Stack>
  );
};

export default DoseRules;
