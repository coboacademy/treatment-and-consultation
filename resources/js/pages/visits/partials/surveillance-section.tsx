import { Box } from '@mui/material';

import RecordMeta from './record-meta';
import type { VisitSurveillance } from './types';
import VisitSection from './visit-section';

type Props = {
  surveillance: VisitSurveillance[];
};

const SurveillanceSection = ({ surveillance }: Props) => (
  <VisitSection title="Vital Signs" count={surveillance.length}>
    {surveillance.map((record) => (
      <Box key={record.id}>
        <Box>
          {record.systolic}/{record.diastolic}
        </Box>
        <Box>Pulse {record.pulse}</Box>
        <Box>Temp {record.temperature.toFixed(1)}°C</Box>
        <Box>RR {record.rr}</Box>
        <Box>SpO₂ {record.spo2}%</Box>
        <Box>{record.o2_supply}</Box>
        {record.note && <Box>{record.note}</Box>}
        <RecordMeta
          createdAt={record.created_at}
          createdBy={record.created_by}
        />
      </Box>
    ))}
  </VisitSection>
);

export default SurveillanceSection;
