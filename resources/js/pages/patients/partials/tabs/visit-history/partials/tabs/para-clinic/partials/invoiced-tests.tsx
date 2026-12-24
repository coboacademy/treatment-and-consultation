import { Alert, Box, Typography } from '@mui/material';

import type { IParaClinicRequest } from '@/interfaces';
import { formatPrice } from '@/utils/format';

type Props = {
  request: IParaClinicRequest;
  message: string;
};

const InvoicedTests = ({ request, message }: Props) => (
  <Box>
    <Typography variant="h6" sx={{ mb: 1 }}>
      Diagnostic Tests
    </Typography>
    <Alert severity="info">{message}</Alert>
    <Box component="ul">
      {request.tests.map((test) => (
        <li key={test.id}>
          <Typography>
            {`${test.test_name} ${formatPrice(test.price ?? 0)}`}
          </Typography>
        </li>
      ))}
    </Box>
    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
      {`Total: ${formatPrice(request.fee ?? 0)}`}
    </Typography>
  </Box>
);

export default InvoicedTests;
