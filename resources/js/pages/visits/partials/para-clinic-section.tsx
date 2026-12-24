import { Box } from '@mui/material';

import RecordMeta from './record-meta';
import type { VisitParaClinicRequest } from './types';
import VisitSection from './visit-section';

type Props = {
  requests: VisitParaClinicRequest[];
};

const ParaClinicSection = ({ requests }: Props) => (
  <VisitSection title="Paraclinic Requests" count={requests.length}>
    {requests.map((request) => (
      <Box key={request.id}>
        <Box>{request.request_number}</Box>
        <Box>
          {`${request.tests_count} ${request.tests_count === 1 ? 'test' : 'tests'}`}
        </Box>
        <Box>{request.status}</Box>
        <RecordMeta createdAt={request.created_at} />
      </Box>
    ))}
  </VisitSection>
);

export default ParaClinicSection;
