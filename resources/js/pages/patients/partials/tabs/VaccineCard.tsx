import { Box, DialogContent } from '@mui/material';
import { text } from '@/text';
import { IPatient } from '@/interfaces/IPatient';
import { calculateAge } from '@/utils/date';
import { formatPhoneNumber } from '@/utils/phone';
import { IVaccineCardItem } from '@/interfaces/IPatientVaccination';
import LabelValue from '@/components/detail/LabelValue';
interface VaccineCardProps {
  patient: IPatient;
  cardData: IVaccineCardItem[];
}
const VaccineCard = ({ patient }: VaccineCardProps) => {
  const t = text;
  return (
    <>
      <DialogContent dividers>
        {/* Patient info */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <LabelValue
            label={'Name'}
            value={`${patient.first_name} ${patient.last_name}`}
          />
          <LabelValue label={'Gender'} value={t(`common.${patient.gender}`)} />
          <LabelValue
            label={'Age'}
            value={`${calculateAge(patient.date_of_birth)} ${'Years'}`}
          />
          <LabelValue
            label={'Phone'}
            value={formatPhoneNumber(patient.phone_number)}
          />
          <LabelValue
            label={'Address'}
            value={[
              patient.province?.name_in_khmer,
              patient.district?.name_in_khmer,
              patient.commune?.name_in_khmer,
              patient.village?.name_in_khmer,
            ]
              .filter(Boolean)
              .join(', ')}
          />
        </Box>
      </DialogContent>
    </>
  );
};
export default VaccineCard;
