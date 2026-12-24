import { Head, Link as InertiaLink } from '@inertiajs/react';
import { ArrowBack, Block } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import ReasonForm from '@/components/common/reason-form';
import { useModal } from '@/components/ui/modal';
import { PAYMENT_STATUS } from '@/config/status-badges';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPurchaseDetail } from '@/interfaces';
import {
  formatCreatedDateTime,
  formatDate,
  formatPrice,
  formatUnitCost,
  getExpiryText,
  getStockLabel,
  getVoidText,
} from '@/utils/format';

type Props = {
  purchase: IPurchaseDetail;
};

const PurchaseShow = ({ purchase }: Props) => {
  const { can } = usePermissions();
  const { openModal } = useModal();
  const {
    id,
    supplier,
    received_date,
    invoice_number,
    notes,
    lines,
    total,
    voided,
  } = purchase;

  const openVoidForm = () => {
    openModal({
      title: `Void Purchase #${id}`,
      content: (
        <ReasonForm
          method="patch"
          url={route('purchases.void', id)}
          description="Its medicines are removed from stock and the purchase stays on record as void. This action cannot be undone."
          submitLabel="Void purchase"
        />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  return (
    <>
      <Head title={`Purchase #${id}`} />
      <Box sx={{ p: 3 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h5" component="h1">
              {`Purchase #${id}`}
            </Typography>
            {voided && (
              <Chip
                label={PAYMENT_STATUS.Void.label}
                size="small"
                sx={PAYMENT_STATUS.Void.sx}
              />
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              component={InertiaLink as React.ElementType}
              href={route('purchases.index')}
              variant="outlined"
              color="secondary"
              startIcon={<ArrowBack sx={{ fontSize: 16 }} />}
            >
              Back
            </Button>
            {can('void_purchase') && !voided && (
              <Button
                variant="outlined"
                color="error"
                startIcon={<Block sx={{ fontSize: 16 }} />}
                onClick={openVoidForm}
              >
                Void purchase
              </Button>
            )}
          </Box>
        </Box>
        {voided && (
          <Alert severity="warning" sx={{ mt: 3, overflowWrap: 'anywhere' }}>
            {getVoidText(voided)}
          </Alert>
        )}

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
            '& dd': { m: 0, overflowWrap: 'anywhere', whiteSpace: 'pre-line' },
          }}
        >
          <dt>Supplier</dt>
          <dd>{supplier}</dd>
          <dt>Received date</dt>
          <dd>{formatDate(received_date)}</dd>
          <dt>Supplier invoice number</dt>
          <dd>{invoice_number ?? '—'}</dd>
          <dt>Recorded by</dt>
          <dd>
            {`${purchase.created_by} on ${formatCreatedDateTime(purchase.created_at)}`}
          </dd>
          <dt>Notes</dt>
          <dd>{notes ?? '—'}</dd>
        </Box>

        <Typography
          id="purchase-lines-heading"
          variant="h6"
          component="h2"
          sx={{ mb: 2 }}
        >
          Medicines
        </Typography>
        <TableContainer
          sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
        >
          <Table
            aria-labelledby="purchase-lines-heading"
            sx={{
              minWidth: 960,
              '& tbody tr:last-child td': { borderBottom: 0 },
            }}
          >
            <TableHead sx={{ bgcolor: 'grey.100' }}>
              <TableRow>
                <TableCell>Medicine</TableCell>
                <TableCell>Batch Number</TableCell>
                <TableCell>Expiry Date</TableCell>
                <TableCell align="right">Packs</TableCell>
                <TableCell align="right">Units per Pack</TableCell>
                <TableCell align="right">Quantity</TableCell>
                <TableCell align="right">Cost per Pack</TableCell>
                <TableCell align="right">Unit Cost</TableCell>
                <TableCell align="right">Line Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell>
                    <Link
                      component={InertiaLink as React.ElementType}
                      href={route('medicines.show', line.medicine.id)}
                    >
                      {line.medicine.label}
                    </Link>
                  </TableCell>
                  <TableCell sx={{ overflowWrap: 'anywhere' }}>
                    {line.batch_number ?? '—'}
                  </TableCell>
                  <TableCell>{getExpiryText(line)}</TableCell>
                  <TableCell align="right">{line.packs}</TableCell>
                  <TableCell align="right">{line.units_per_pack}</TableCell>
                  <TableCell align="right">
                    {getStockLabel({
                      stock_quantity: line.quantity,
                      unit: line.medicine.unit,
                    })}
                  </TableCell>
                  <TableCell align="right">
                    {formatPrice(line.cost_per_pack)}
                  </TableCell>
                  <TableCell align="right">
                    {formatUnitCost(line.unit_cost)}
                  </TableCell>
                  <TableCell align="right">{formatPrice(line.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography
          variant="h6"
          component="p"
          sx={{ mt: 2, textAlign: 'right' }}
        >
          {`Total: ${formatPrice(total)}`}
        </Typography>
      </Box>
    </>
  );
};

export default PurchaseShow;
