import { Link } from '@inertiajs/react';
import {
  Box,
  Card,
  CardActionArea,
  Stack,
  Typography,
  type SvgIcon,
} from '@mui/material';
import type { ElementType } from 'react';

import { PANEL_SX } from './panel';

export type Summary = {
  title: string;
  value: number | string;
  note: string;
  color: string;
  icon: typeof SvgIcon;
  urgent?: boolean;
  href?: string;
  target?: string;
};

type Props = {
  items: Summary[];
};

const SummaryStrip = ({ items }: Props) => (
  <Box
    sx={{
      display: 'grid',
      gap: 1.5,
      gridTemplateColumns: {
        xs: 'repeat(2, minmax(0, 1fr))',
        md: `repeat(${Math.min(items.length, 3)}, minmax(0, 1fr))`,
        lg: `repeat(${items.length}, minmax(0, 1fr))`,
      },
    }}
  >
    {items.map(
      ({ title, value, note, icon: Icon, urgent, color, href, target }) => (
        <Card key={title} sx={PANEL_SX}>
          <CardActionArea
            component={(href ? Link : 'button') as ElementType}
            href={href}
            onClick={
              target
                ? () => {
                  const section = document.getElementById(target);
                  section?.focus({ preventScroll: true });
                  section?.scrollIntoView({ block: 'start' });
                }
                : undefined
            }
            sx={{
              height: '100%',
              p: 2,
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              gap: 1,
            }}
          >
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <Icon
                fontSize="small"
                sx={{ color: urgent ? 'error.main' : color }}
              />
              <Typography
                variant="body2"
                sx={{ color: 'text.secondary', fontWeight: 'medium' }}
              >
                {title}
              </Typography>
            </Stack>
            <Typography
              component="p"
              variant="h5"
              sx={{
                mt: 'auto',
                fontWeight: 'bold',
                overflowWrap: 'anywhere',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {value}
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: urgent ? 'error.main' : 'text.secondary' }}
            >
              {note}
            </Typography>
          </CardActionArea>
        </Card>
      ),
    )}
  </Box>
);

export default SummaryStrip;
