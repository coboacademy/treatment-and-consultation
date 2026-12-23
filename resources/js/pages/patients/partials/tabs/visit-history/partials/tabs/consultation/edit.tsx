import type { IConsultation, IPatient } from '@/interfaces';

import ConsultationPage from './partials/consultation-page';

type Props = {
  patient: IPatient;
  consultation: IConsultation;
};

const EditConsultation = ({ patient, consultation }: Props) => (
  <ConsultationPage patient={patient} consultation={consultation} />
);

export default EditConsultation;
