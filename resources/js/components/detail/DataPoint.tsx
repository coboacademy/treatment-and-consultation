import { Box, Typography } from '@mui/material';

type Props = {
  label: string;
  children: React.ReactElement;
};

const DataPoint = ({ label, children }: Props) => {
  return (
    <Box>
      <Typography>{label}</Typography>
      {children}
    </Box>
  );
};

export default DataPoint;
