import { Box, DialogContent } from '@mui/material';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();

  return (
    <>
      <DialogContent dividers>
        {/* Patient info */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: "wrap" }}>
          <LabelValue
            label={t('common.name')}
            value={`${patient.first_name} ${patient.last_name}`}
          />
          <LabelValue
            label={t('common.gender')}
            value={t(`common.${patient.gender}`)}
          />
          <LabelValue
            label={t('common.age')}
            value={`${calculateAge(patient.date_of_birth)} ${t('common.years')}`}
          />
          <LabelValue
            label={t('common.phone')}
            value={formatPhoneNumber(patient.phone_number)}
          />
          <LabelValue
            label={t('patients.form.address')}
            value={
              [
                patient.province?.name_in_khmer,
                patient.district?.name_in_khmer,
                patient.commune?.name_in_khmer,
                patient.village?.name_in_khmer,
              ]
                .filter(Boolean)
                .join(', ')
            }
          />
        </Box>
      </DialogContent>
    </>
  );
};

export default VaccineCard;
