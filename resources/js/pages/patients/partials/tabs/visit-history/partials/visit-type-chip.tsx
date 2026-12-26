import { HotelOutlined, MedicalServicesOutlined } from '@mui/icons-material';
import { Chip } from '@mui/material';

import type { IVisit } from '@/interfaces';

type Props = {
  type: IVisit['type'];
};

const VisitTypeChip = ({ type }: Props) => {
  const isInpatient = type === 'IPD';

  return (
    <Chip
      component="span"
      label={type}
      size="small"
      color={isInpatient ? 'warning' : 'info'}
      icon={isInpatient ? <HotelOutlined /> : <MedicalServicesOutlined />}
    />
  );
};

export default VisitTypeChip;
