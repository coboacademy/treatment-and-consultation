import { usePage } from '@inertiajs/react';
import { Add } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import Pagination from '@/components/ui/table/pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IMedicationOrder,
  IMedicationRoute,
  IMedicineOption,
  IPagination,
} from '@/interfaces';

import { useMedicationSearch } from '../../use-medication-search';
import MarForm from './partials/mar-form';
import MedicationOrderGroup from './partials/medication-order-group';

type Props = {
  patientId: number;
  visitId: number;
};

const MedicationOrdersTab = ({ patientId, visitId }: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const { medicationOrders, medicines, medicationRoutes } = usePage<{
    medicationOrders: IPagination<IMedicationOrder>;
    medicines: IMedicineOption[];
    medicationRoutes: Pick<IMedicationRoute, 'id' | 'name'>[];
  }>().props;
  const { searchTerm, setSearchTerm, baseUrl } = useMedicationSearch(
    visitId,
    'medication-orders',
  );

  const { data: orders, ...pagination } = medicationOrders;

  const openMedicationOrderForm = (order?: IMedicationOrder) => {
    openModal({
      title: order
        ? `Edit ${order.medicine?.name ?? 'medication order'}`
        : 'Add to Drug Chart',
      content: (
        <MarForm
          patientId={patientId}
          visitId={visitId}
          medicines={medicines}
          routes={medicationRoutes}
          order={order}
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
          sx={{ maxWidth: '100%' }}
          placeholder="Search medicine"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        {can('create_medication_order') && (
          <Button
            onClick={() => openMedicationOrderForm()}
            startIcon={<Add sx={{ fontSize: 16 }} />}
            variant="contained"
          >
            Add Medicine
          </Button>
        )}
      </Box>

      {orders.length === 0 ? (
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
          {orders.map((order) => (
            <MedicationOrderGroup
              key={order.id}
              order={order}
              visitId={visitId}
              onEdit={openMedicationOrderForm}
            />
          ))}
        </Box>
      )}

      {pagination.last_page > 1 && (
        <Box sx={{ mt: 2 }}>
          <Pagination
            meta={pagination}
            baseUrl={baseUrl}
            only={['medicationOrders']}
          />
        </Box>
      )}
    </>
  );
};

export default MedicationOrdersTab;
