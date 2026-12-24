import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import type { IVaccineAgeRule } from '@/interfaces';
import {
  getAgeRangeTitle,
  getIntervalText,
  getScheduleDays,
} from './age-rule-text';
import { getDefaultAgeRuleValues } from './default-values';

type Props = {
  ageRule: IVaccineAgeRule;
};

const AgeRuleDetails = ({ ageRule }: Props) => {
  const values = getDefaultAgeRuleValues(ageRule);
  const title = getAgeRangeTitle(values);
  const scheduleDays = getScheduleDays(values.dose_rules);

  return (
    <Box component="section">
      <Typography variant="subtitle1" component="h4" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <TableContainer
        sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
      >
        <Table
          size="small"
          aria-label={`Doses for ${title}`}
          sx={{
            tableLayout: 'fixed',
            '& tbody tr:last-child td': { borderBottom: 0 },
          }}
        >
          <TableHead sx={{ bgcolor: 'grey.100' }}>
            <TableRow>
              <TableCell sx={{ width: 90 }}>Dose</TableCell>
              <TableCell>When</TableCell>
              <TableCell sx={{ width: 110 }}>Schedule</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {values.dose_rules.map((doseRule, index) => (
              <TableRow key={index}>
                <TableCell sx={{ fontWeight: 500 }}>
                  {`Dose ${index + 1}`}
                </TableCell>
                <TableCell>{getIntervalText(doseRule, index)}</TableCell>
                <TableCell>
                  {scheduleDays ? `Day ${scheduleDays[index]}` : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default AgeRuleDetails;
