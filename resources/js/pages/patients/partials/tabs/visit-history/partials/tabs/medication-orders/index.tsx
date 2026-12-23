import { Box, Button, Typography } from '@mui/material';
import { usePage } from '@inertiajs/react';
import { Add } from '@mui/icons-material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import SearchBar from '@/components/common/search-bar';
import MarForm from '@/pages/patients/partials/tabs/visit-history/partials/tabs/medication-orders/partials/mar-form';
import MedicationOrderGroup from '@/pages/patients/partials/tabs/visit-history/partials/tabs/medication-orders/partials/medication-order-group';
import { type IMedicationOrder } from '@/interfaces';
import Pagination from '@/components/ui/table/pagination';
import { useMedicationSearch } from '../../use-medication-search';

interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

type Props = {
  patientId: number;
  visitId: number;
};

const MedicationOrdersTab = ({ patientId, visitId }: Props) => {
  const { openModal, closeModal } = useModal();
  const { can } = usePermissions();
  const { medicationOrders, activeVisits, medicines, medicationRoutes } =
    usePage<{
      medicationOrders: PaginatedData<IMedicationOrder>;
      activeVisits: {
        id: number;
        type: string;
        visit_date: string;
        created_by?: string;
      }[];
      medicines: { id: number; name: string }[];
      medicationRoutes: { id: number; name: string }[];
    }>().props;

  const { searchTerm, setSearchTerm, baseUrl } = useMedicationSearch(visitId, 'medication-orders');

  const { data, ...pagination } = medicationOrders;

  const handleCreate = () => {
    openModal({
      title: 'Add to Drug Chart',
      content: (
        <MarForm
          patientId={patientId}
          activeVisits={activeVisits}
          medicines={medicines}
          routes={medicationRoutes}
          selectedVisitId={visitId}
          onClose={() => closeModal()}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  const handleEdit = (order: IMedicationOrder) => {
    openModal({
      title: 'Edit Prescription',
      content: (
        <MarForm
          patientId={patientId}
          activeVisits={activeVisits}
          medicines={medicines}
          routes={medicationRoutes}
          order={order}
          selectedVisitId={visitId}
          onClose={() => closeModal()}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
          gap: 2,
          flexWrap: 'wrap',
        }}
      >
        <SearchBar
          sx={{ width: 350, maxWidth: '100%' }}
          placeholder="Search medicine"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        {can('create_medication_order') && (
          <Button
            onClick={handleCreate}
            startIcon={<Add sx={{ fontSize: 16 }} />}
            variant="contained"
          >
            Add Medicine
          </Button>
        )}
      </Box>

      {data.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            No Medication Orders
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {searchTerm
              ? 'Try a different search term'
              : 'No medication orders have been added to this visit yet.'}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {data.map((order) => (
            <MedicationOrderGroup
              key={order.id}
              order={order}
              visitId={visitId}
              onEdit={handleEdit}
            />
          ))}
        </Box>
      )}

      {pagination.last_page > 1 && (
        <Box sx={{ mt: 2 }}>
          <Pagination
            meta={{
              current_page: pagination.current_page,
              last_page: pagination.last_page,
              per_page: pagination.per_page,
              total: pagination.total,
              from: pagination.from,
              to: pagination.to,
            }}
            baseUrl={baseUrl}
            only={['medicationOrders']}
          />
        </Box>
      )}
    </>
  );
};

export default MedicationOrdersTab;
