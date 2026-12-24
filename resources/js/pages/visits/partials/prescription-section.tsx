import { Box } from '@mui/material';

import RecordMeta from './record-meta';
import type { VisitPrescription, VisitPrescriptionItem } from './types';
import VisitSection from './visit-section';

type Props = {
  prescriptions: VisitPrescription[];
};

const getDoses = (item: VisitPrescriptionItem) =>
  [item.morning, item.afternoon, item.evening, item.night]
    .filter((dose) => Number(dose) > 0)
    .join('/');

const PrescriptionSection = ({ prescriptions }: Props) => (
  <VisitSection title="Prescriptions" count={prescriptions.length}>
    {prescriptions.map((prescription) => (
      <Box key={prescription.id}>
        <Box>{`Prescription #${prescription.id}`}</Box>
        <Box>
          {`${prescription.items.length} ${prescription.items.length === 1 ? 'medicine' : 'medicines'}`}
        </Box>
        <RecordMeta
          createdAt={prescription.created_at}
          createdBy={prescription.created_by}
        />
        {prescription.items.map((item) => (
          <Box key={item.id}>
            <Box>{item.medicine ?? '—'}</Box>
            <Box>{item.route?.name}</Box>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              {getDoses(item)}
              <Box component="span">{item.unit}</Box>
            </Box>
            {!!item.number_of_day && <Box>{`${item.number_of_day}d`}</Box>}
            {!!item.quantity && <Box>{`Qty: ${item.quantity}`}</Box>}
            {item.notes && <Box>{item.notes}</Box>}
          </Box>
        ))}
        {prescription.notes && <Box>{`Note: ${prescription.notes}`}</Box>}
      </Box>
    ))}
  </VisitSection>
);

export default PrescriptionSection;
