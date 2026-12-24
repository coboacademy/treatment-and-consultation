import { Box } from '@mui/material';

import { formatPrice } from '@/utils/format';

import RecordMeta from './record-meta';
import type { VisitConsultation } from './types';
import VisitSection from './visit-section';

type Props = {
  consultations: VisitConsultation[];
};

const ConsultationSection = ({ consultations }: Props) => (
  <VisitSection title="Consultations" count={consultations.length}>
    {consultations.map((consultation) => (
      <Box key={consultation.id}>
        <Box>{consultation.chief_complaint}</Box>
        {consultation.diagnosis && <Box>{consultation.diagnosis}</Box>}
        {consultation.fee > 0 && <Box>{formatPrice(consultation.fee)}</Box>}
        <RecordMeta
          createdAt={consultation.created_at}
          createdBy={consultation.created_by}
        />
      </Box>
    ))}
  </VisitSection>
);

export default ConsultationSection;
