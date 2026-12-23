import type { IPatient } from '@/interfaces';

import ConsultationPage from './partials/consultation-page';

type Props = {
  patient: IPatient;
  visitId: number | null;
};

const CreateConsultation = ({ patient, visitId }: Props) => (
  <ConsultationPage patient={patient} visitId={visitId} />
);

export default CreateConsultation;
