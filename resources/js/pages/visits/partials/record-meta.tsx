import { Box } from '@mui/material';

import { formatDate } from '@/utils/format';

type Props = {
  createdAt: string;
  createdBy?: string | null;
};

const RecordMeta = ({ createdAt, createdBy }: Props) => (
  <>
    <Box>{formatDate(createdAt)}</Box>
    {createdBy && <Box>by {createdBy}</Box>}
  </>
);

export default RecordMeta;
