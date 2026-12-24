import { Link, usePage } from '@inertiajs/react';
import { Add, ReceiptLong } from '@mui/icons-material';
import {
  Button,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';

import ReasonForm from '@/components/common/reason-form';
import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type { ICharge, IPatient, IPatientBilling } from '@/interfaces';
import { formatDate, formatPrice } from '@/utils/format';

import { BILLING_RELOAD_PROPS, CHARGE_SOURCES } from './partials/billing-options';
import InvoiceDetails from './partials/invoice-details';
import InvoiceForm from './partials/invoice-form';
import InvoiceTable from './partials/invoice-table';
import WaivedChargeTable from './partials/waived-charge-table';

type Props = {
  patient: IPatient;
};

const PatientBillingTab = ({ patient }: Props) => {
  const patientId = patient.id;
  const {
    charges,
    invoices,
    not_invoiced_total,
    today,
    unpaid_balance,
    waived_charges,
  } = usePage<{ patientBilling: IPatientBilling }>().props.patientBilling;
  const { can } = usePermissions();
  const { openModal } = useModal();
  const [openInvoiceId, setOpenInvoiceId] = useState<number | null>(null);
  const openInvoice = invoices.find(({ id }) => id === openInvoiceId);
  const canUpdateBilling = can('update_billing');
  const canVoidBilling = can('void_billing');
  const canViewVisits = can('view_visit');

  const openInvoiceForm = () => {
    openModal({
      title: 'New Invoice',
      content: <InvoiceForm patientId={patientId} charges={charges} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const openWaiveForm = (charge: ICharge) => {
    openModal({
      title: `Waive ${charge.description}`,
      content: (
        <ReasonForm
          method="post"
          url={route('patients.charges.waiver.store', [patientId, charge.id])}
          description="This charge will not be collected and cannot be invoiced. You can bring it back later."
          submitLabel="Waive charge"
          only={BILLING_RELOAD_PROPS}
        />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  if (openInvoice) {
    return (
      <InvoiceDetails
        patient={patient}
        invoice={openInvoice}
        today={today}
        canUpdateBilling={canUpdateBilling}
        canVoidBilling={canVoidBilling}
        onBack={() => setOpenInvoiceId(null)}
      />
    );
  }

  return (
    <Stack sx={{ p: 2, gap: 2 }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Typography id="not-invoiced-heading" variant="h6" component="h2">
          Not Invoiced
        </Typography>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 2 }}>
          <Typography variant="subtitle1" component="p">
            {`Total: ${formatPrice(not_invoiced_total)}`}
          </Typography>
          {canUpdateBilling && charges.length > 0 && (
            <Button
              variant="contained"
              startIcon={<Add sx={{ fontSize: 16 }} />}
              disabled={charges.every(({ amount }) => amount === null)}
              onClick={openInvoiceForm}
            >
              Create invoice
            </Button>
          )}
        </Stack>
      </Stack>

      {charges.length === 0 ? (
        <Stack
          sx={{
            alignItems: 'center',
            textAlign: 'center',
            py: 8,
            px: 2,
            gap: 1,
            color: 'text.secondary',
            border: 1,
            borderColor: 'divider',
            borderRadius: 1,
          }}
        >
          <ReceiptLong color="primary" fontSize="large" />
          <Typography variant="body2">No charges to invoice</Typography>
          <Typography variant="caption">
            Charges appear here after a consultation with a fee, a dispensed
            medicine, a para clinic request or an administered vaccine dose.
          </Typography>
        </Stack>
      ) : (
        <TableContainer
          sx={{ border: 1, borderColor: 'divider', borderRadius: 1 }}
        >
          <Table
            aria-labelledby="not-invoiced-heading"
            sx={{
              minWidth: 640,
              '& tbody tr:last-child td': { borderBottom: 0 },
            }}
          >
            <TableHead sx={{ bgcolor: 'grey.100' }}>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Source</TableCell>
                <TableCell>Description</TableCell>
                <TableCell align="right">Amount</TableCell>
                {canViewVisits && <TableCell>Visit</TableCell>}
                {canVoidBilling && <TableCell>Action</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {charges.map((charge) => (
                <TableRow key={charge.id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {formatDate(charge.date)}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {CHARGE_SOURCES[charge.source]}
                  </TableCell>
                  <TableCell sx={{ width: '50%', overflowWrap: 'anywhere' }}>
                    {charge.description}
                  </TableCell>
                  <TableCell align="right">
                    {charge.amount === null ? (
                      <Chip label="Price missing" color="warning" size="small" />
                    ) : (
                      formatPrice(charge.amount)
                    )}
                  </TableCell>
                  {canViewVisits && (
                    <TableCell>
                      {charge.visit_id && (
                        <Button
                          component={Link as React.ElementType}
                          href={route('patients.show', {
                            patient: patientId,
                            visit: charge.visit_id,
                            section: 'visit-history',
                          })}
                          size="small"
                          aria-label={`View visit for ${charge.description}`}
                        >
                          View visit
                        </Button>
                      )}
                    </TableCell>
                  )}
                  {canVoidBilling && (
                    <TableCell>
                      <Button
                        size="small"
                        aria-label={`Waive ${charge.description}`}
                        onClick={() => openWaiveForm(charge)}
                      >
                        Waive
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {waived_charges.length > 0 && (
        <>
          <Typography
            id="waived-heading"
            variant="h6"
            component="h2"
            sx={{ mt: 2 }}
          >
            Waived Charges
          </Typography>
          <WaivedChargeTable
            patientId={patientId}
            charges={waived_charges}
            canVoid={canVoidBilling}
          />
        </>
      )}

      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
          mt: 2,
        }}
      >
        <Typography id="invoices-heading" variant="h6" component="h2">
          Invoices
        </Typography>
        <Typography variant="subtitle1" component="p">
          {`Unpaid balance: ${formatPrice(unpaid_balance)}`}
        </Typography>
      </Stack>
      <InvoiceTable invoices={invoices} onOpen={setOpenInvoiceId} />
    </Stack>
  );
};

export default PatientBillingTab;
