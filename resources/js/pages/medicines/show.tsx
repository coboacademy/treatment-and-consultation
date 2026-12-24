import type { SyntheticEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Add, ArrowBack } from '@mui/icons-material';
import { Box, Button, Tab, Tabs, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IMedicine,
  IMedicineBatch,
  IPagination,
  IStockMovement,
} from '@/interfaces';
import { formatPrice, getStockLabel } from '@/utils/format';
import BatchList from './partials/batch-list';
import OpeningStockForm from './partials/opening-stock';
import StockHistory from './partials/stock-history';

type Props = {
  medicine: IMedicine;
  batches?: IPagination<IMedicineBatch>;
  movements?: IPagination<IStockMovement>;
};

type StockTab = 'batches' | 'history';

const TABS: { key: StockTab; label: string }[] = [
  { key: 'batches', label: 'Batches' },
  { key: 'history', label: 'Stock History' },
];

const MedicineShow = ({ medicine, batches, movements }: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const {
    label,
    unit,
    unit_price,
    low_stock_at,
    stock_quantity,
    expired_quantity,
  } = medicine;

  const activeTab: StockTab = movements ? 'history' : 'batches';

  const handleTabChange = (_: SyntheticEvent, tab: StockTab) => {
    router.get(
      route('medicines.show', medicine.id),
      { tab },
      { preserveState: true, replace: true },
    );
  };

  const openOpeningStockForm = () => {
    openModal({
      title: `Add opening stock of ${label}`,
      content: <OpeningStockForm medicine={medicine} />,
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  return (
    <>
      <Head title="Medicine Detail" />
      <Box
        sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="h5" component="h1">
            {label}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {can('view_medicine') && (
              <Button
                component={Link as React.ElementType}
                href={route('medicines.index')}
                variant="outlined"
                color="secondary"
                startIcon={<ArrowBack sx={{ fontSize: 16 }} />}
              >
                Back
              </Button>
            )}
            {can('adjust_stock') && (
              <Button
                onClick={openOpeningStockForm}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                Opening Stock
              </Button>
            )}
          </Box>
        </Box>

        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'fit-content(40%) 1fr',
            columnGap: 3,
            rowGap: 1,
            my: 3,
            typography: 'body2',
            '& dt': { color: 'text.secondary' },
            '& dd': { m: 0 },
          }}
        >
          <dt>In stock</dt>
          <dd>{getStockLabel({ stock_quantity, unit })}</dd>
          <dt>Expired</dt>
          <dd>{getStockLabel({ stock_quantity: expired_quantity, unit })}</dd>
          <dt>Low stock at</dt>
          <dd>
            {low_stock_at === null
              ? '—'
              : getStockLabel({ stock_quantity: low_stock_at, unit })}
          </dd>
          <dt>Unit price</dt>
          <dd>{unit_price === null ? '—' : formatPrice(unit_price)}</dd>
        </Box>

        <Tabs
          aria-label="Medicine stock"
          value={activeTab}
          onChange={handleTabChange}
        >
          {TABS.map(({ key, label }) => (
            <Tab
              key={key}
              id={`medicine-${key}-tab`}
              value={key}
              aria-controls="medicine-stock-panel"
              label={label}
            />
          ))}
        </Tabs>
        <Box
          role="tabpanel"
          id="medicine-stock-panel"
          aria-labelledby={`medicine-${activeTab}-tab`}
          sx={{ flex: 1, mt: 2, minHeight: 0 }}
        >
          {batches && <BatchList medicine={medicine} batches={batches} />}
          {movements && (
            <StockHistory medicine={medicine} movements={movements} />
          )}
        </Box>
      </Box>
    </>
  );
};

export default MedicineShow;
