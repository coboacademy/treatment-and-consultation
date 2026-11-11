import { Box, DialogContent } from '@mui/material';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Print as Printer,
  Vaccines as Syringe,
  CheckCircle,
  AccessTime as Clock,
  WarningAmber as AlertTriangle,
} from '@mui/icons-material';
import { IPatient } from '@/interfaces/IPatient';
import { calculateAge, formatDob } from '@/utils/date';
import { IVaccineCardItem } from '@/interfaces/IPatientVaccination';
import { Button } from '@/components/ui/button';
import LabelValue from '@/components/detail/LabelValue';

interface VaccineCardProps {
  patient: IPatient;
  cardData: IVaccineCardItem[];
}

const VaccineCard = ({ patient, cardData }: VaccineCardProps) => {
  const { t } = useTranslation();
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const originalTitle = document.title;
    document.title = t('patients.vaccination.cardDocumentTitle', {
      khmer_last_name: patient.khmer_last_name,
      khmer_first_name: patient.khmer_first_name,
    });
    window.print();
    document.title = originalTitle;
  };

  const ageInMonths = (() => {
    const dob = new Date(patient.date_of_birth);
    const now = new Date();
    return (
      (now.getFullYear() - dob.getFullYear()) * 12 +
      (now.getMonth() - dob.getMonth())
    );
  })();

  const ageDisplay =
    ageInMonths >= 12
      ? t('patients.vaccination.ageYearsMonths', {
        years: Math.floor(ageInMonths / 12),
        months: ageInMonths % 12,
      })
      : t('patients.vaccination.ageMonths', { months: ageInMonths });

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
            value={patient.phone_number}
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
