import { Typography } from '@mui/material';

type Props = {
  label: string;
  value: string;
};

const LabelValue = ({ label, value }: Props) => {
  return (
    <Typography>
      {label}: {value}
    </Typography>
  );
};

export default LabelValue;
