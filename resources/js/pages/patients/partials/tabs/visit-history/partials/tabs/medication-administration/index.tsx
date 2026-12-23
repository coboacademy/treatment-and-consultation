import { Box, Typography } from '@mui/material';
import { usePage } from '@inertiajs/react';

import { useModal } from '@/components/ui/modal';
import SearchBar from '@/components/common/search-bar';
import {
  type IMedicationOrder,
  type IMedicationAdministration,
} from '@/interfaces';
import Pagination from '@/components/ui/table/pagination';
import { useMedicationSearch } from '../../use-medication-search';

import MedicationOrderCard from './partials/medication-order-card';
import AdministerDialog from './partials/administer-dialog';
import NotAdministeredDialog from './partials/not-administered-dialog';
import AdministrationHistoryDialog from './partials/administration-history-dialog';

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
  visitId: number;
};
const MedicationAdministrationTab = ({ visitId }: Props) => {
  const { medicationOrders } = usePage<{
    medicationOrders: PaginatedData<IMedicationOrder>;
  }>().props;
  const { openModal, closeModal } = useModal();
  const { searchTerm, setSearchTerm, baseUrl } = useMedicationSearch(visitId, 'medication-administration');
  const { data, ...pagination } = medicationOrders;
  const handleAdminister = (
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
          onClose={() => closeModal()}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'md' },
    });
  };
  const handleNotAdministered = (
    order: IMedicationOrder,
    administration: IMedicationAdministration,
    variant: 'missed' | 'refused',
  ) => {
    const title =
      variant === 'missed' ? 'Record as missed' : 'Record as refused';
    openModal({
      title,
      content: (
        <NotAdministeredDialog
          order={order}
          administration={administration}
          visitId={visitId}
          variant={variant}
          onClose={() => closeModal()}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'md' },
    });
  };
  const handleViewHistory = (order: IMedicationOrder) => {
    openModal({
      title: `Administration history: ${order.medicine?.name ?? 'Medication'}`,
      content: (
        <AdministrationHistoryDialog
          order={order}
          onClose={() => closeModal()}
        />
      ),
      config: { maxWidth: 'lg' },
    });
  };

  return (
    <>
      <SearchBar
        sx={{ width: 350, maxWidth: '100%', mb: 3 }}
        placeholder="Search medicine"
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
      />

      {data.length === 0 ? (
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
          {data.map((order) => (
            <MedicationOrderCard
              key={order.id}
              order={order}
              visitId={visitId}
              onAdminister={handleAdminister}
              onNotAdministered={handleNotAdministered}
              onViewHistory={handleViewHistory}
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

export default MedicationAdministrationTab;
