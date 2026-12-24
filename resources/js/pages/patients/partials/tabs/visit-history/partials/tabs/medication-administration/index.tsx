import { usePage } from '@inertiajs/react';
import { Box, Typography } from '@mui/material';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import Pagination from '@/components/ui/table/pagination';
import type {
  IMedicationAdministration,
  IMedicationOrder,
  IPagination,
} from '@/interfaces';

import { useMedicationSearch } from '../../use-medication-search';
import AdministerDialog from './partials/administer-dialog';
import AdministrationHistoryDialog from './partials/administration-history-dialog';
import MedicationOrderCard from './partials/medication-order-card';
import NotAdministeredDialog from './partials/not-administered-dialog';

type Props = {
  visitId: number;
};

const MedicationAdministrationTab = ({ visitId }: Props) => {
  const { medicationOrders } = usePage<{
    medicationOrders: IPagination<IMedicationOrder>;
  }>().props;
  const { openModal } = useModal();
  const { searchTerm, setSearchTerm, baseUrl } = useMedicationSearch(visitId, 'medication-administration');
  const { data: orders, ...pagination } = medicationOrders;

  const openAdministerForm = (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
  ) => {
    openModal({
      title: 'Confirm medication administration',
      content: (
        <AdministerDialog
          order={order}
          administration={administration}
          visitId={visitId}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'md' },
    });
  };

  const openNotAdministeredForm = (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
    variant: 'missed' | 'refused',
  ) => {
    openModal({
      title: `Record as ${variant}`,
      content: (
        <NotAdministeredDialog
          order={order}
          administration={administration}
          visitId={visitId}
          variant={variant}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'md' },
    });
  };

  const openHistory = (order: IMedicationOrder) => {
    openModal({
      title: `Administration history: ${order.medicine?.name ?? 'Medication'}`,
      content: (
        <AdministrationHistoryDialog
          order={order}
        />
      ),
      config: { maxWidth: 'lg' },
    });
  };

  return (
    <>
      <SearchBar
        sx={{ maxWidth: '100%', mb: 3 }}
        placeholder="Search medicine"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
      />

      {orders.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            No medication administrations yet
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {searchTerm
              ? 'Try a different search term'
              : 'Medication administrations will appear here.'}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {orders.map((order) => (
            <MedicationOrderCard
              key={order.id}
              order={order}
              visitId={visitId}
              onAdminister={openAdministerForm}
              onNotAdministered={openNotAdministeredForm}
              onViewHistory={openHistory}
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

export default MedicationAdministrationTab;
