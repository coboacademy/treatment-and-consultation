import type { IConsultation, IPatient } from '@/interfaces';

import ConsultationPage from './partials/consultation-page';

type Props = {
  patient: IPatient;
  consultation: IConsultation;
};

const ShowConsultation = ({ patient, consultation }: Props) => (
  <ConsultationPage patient={patient} consultation={consultation} viewOnly />
);

export default ShowConsultation;
