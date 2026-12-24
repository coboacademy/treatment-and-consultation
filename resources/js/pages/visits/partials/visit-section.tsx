import type { ReactNode } from 'react';
import { Box } from '@mui/material';

type Props = {
  title: string;
  count: number;
  children: ReactNode;
};

const VisitSection = ({ title, count, children }: Props) => {
  if (count === 0) {
    return null;
  }

  return (
    <Box>
      <Box>
        {title} <Box>({count})</Box>
      </Box>
      <Box>{children}</Box>
    </Box>
  );
};

export default VisitSection;
