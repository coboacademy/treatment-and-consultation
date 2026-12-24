import { Stack, Typography } from '@mui/material';

import type { IInvoice } from '@/interfaces';
import { formatPrice } from '@/utils/format';

type Props = {
  invoice: IInvoice;
};

const InvoiceTotals = ({ invoice }: Props) => {
  const totals = [
    { label: 'Subtotal', amount: formatPrice(invoice.subtotal) },
    ...(invoice.discount > 0
      ? [
        {
          label: `Discount (${invoice.discount_reason})`,
          amount: `-${formatPrice(invoice.discount)}`,
        },
      ]
      : []),
    { label: 'Total', amount: formatPrice(invoice.total) },
    { label: 'Balance', amount: formatPrice(invoice.balance) },
  ];

  return (
    <Stack
      component="dl"
      sx={{
        alignSelf: 'flex-end',
        width: '100%',
        maxWidth: 360,
        gap: 1,
        m: 0,
        breakInside: 'avoid',
        '& dd': { m: 0, fontWeight: 600 },
      }}
    >
      {totals.map(({ label, amount }) => (
        <Stack
          key={label}
          direction="row"
          sx={{ justifyContent: 'space-between', gap: 2 }}
        >
          <Typography
            component="dt"
            sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
          >
            {label}
          </Typography>
          <Typography component="dd">{amount}</Typography>
        </Stack>
      ))}
    </Stack>
  );
};

export default InvoiceTotals;
