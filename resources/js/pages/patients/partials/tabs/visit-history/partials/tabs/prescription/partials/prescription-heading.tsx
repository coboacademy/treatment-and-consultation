import { Typography } from '@mui/material';

type Props = {
  titleSize: string;
};

const headingSx = {
  fontFamily: 'Moul',
  color: 'info.main',
  textAlign: 'center',
  letterSpacing: 1,
};

const PrescriptionHeading = ({ titleSize }: Props) => {
  return (
    <>
      <Typography sx={{ ...headingSx, fontSize: titleSize }}>
        ព្រះរាជាណាចក្រកម្ពុជា
      </Typography>
      <Typography sx={{ ...headingSx, mt: 0.5, fontSize: '1rem' }}>
        ជាតិ សាសនា ព្រះមហាក្សត្រ
      </Typography>
    </>
  );
};

export default PrescriptionHeading;
