import { Box, DialogContent, Stack, Typography } from '@mui/material';

import type { IVaccine } from '@/interfaces';
import { formatCreatedDateTime, formatPrice } from '@/utils/format';
import AgeRuleDetails from './age-rule-details';

type Props = {
  vaccine: IVaccine;
};

const VaccineDetails = ({ vaccine }: Props) => {
  const { description, price, created_at, age_rules } = vaccine;

  return (
    <DialogContent dividers>
      <Box
        component="dl"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'fit-content(40%) 1fr',
          columnGap: 3,
          rowGap: 1,
          m: 0,
          typography: 'body2',
          overflowWrap: 'anywhere',
          '& dt': { color: 'text.secondary' },
          '& dd': { m: 0, whiteSpace: 'pre-line' },
        }}
      >
        <dt>Price</dt>
        <dd>{price === null ? '—' : formatPrice(price)}</dd>
        <dt>Description</dt>
        <dd>{description || '—'}</dd>
        <dt>Created</dt>
        <dd>{formatCreatedDateTime(created_at)}</dd>
      </Box>
      <Typography variant="h6" component="h3" sx={{ my: 3 }}>
        Age Rules
      </Typography>
      {age_rules.length === 0 ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          No age rules yet. Edit the vaccine to add one.
        </Typography>
      ) : (
        <Stack spacing={3}>
          {age_rules.map((ageRule) => (
            <AgeRuleDetails key={ageRule.id} ageRule={ageRule} />
          ))}
        </Stack>
      )}
    </DialogContent>
  );
};

export default VaccineDetails;
