import { Link } from '@inertiajs/react';
import {
  Pagination,
  Button,
  Card,
  Chip,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { useId, type ElementType } from 'react';

import type { StatusBadge } from '@/config/status-badges';

import type { Section } from './sections';
import { PANEL_SX } from './panel';

export type DashboardRow = {
  id: string | number;
  href: string;
  title: string;
  details: string;
  value?: string;
  badges?: StatusBadge[];
};

type Props = {
  section: Section;
  page: number | null;
  pageSize: number;
  onPage: (page: number | null) => void;
};

const DashboardSection = ({ section, page, pageSize, onPage }: Props) => {
  const headingId = useId();
  const listId = useId();
  const { title, count, rows, key, urgent, icon: Icon, color } = section;

  return (
    <Card
      component="section"
      id={key}
      tabIndex={-1}
      aria-labelledby={headingId}
      sx={PANEL_SX}
    >
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, p: 2 }}>
        <Icon fontSize="small" sx={{ color: urgent ? 'error.main' : color }} />
        <Typography
          id={headingId}
          variant="subtitle1"
          component="h2"
          sx={{ fontWeight: 'bold' }}
        >
          {title}
        </Typography>
        <Chip size="small" label={count} />
        {count > 5 && (
          <Button
            size="small"
            variant="text"
            sx={{ ml: 'auto' }}
            aria-expanded={page !== null}
            aria-controls={listId}
            onClick={() => onPage(page ? null : 1)}
          >
            {page ? 'Show less' : 'View all'}
          </Button>
        )}
      </Stack>
      <List id={listId} disablePadding>
        {rows.map(({ id, href, title, details, value, badges }) => (
          <ListItem
            key={id}
            disablePadding
            divider
            sx={{ '&:last-child': { borderBottom: 0 } }}
          >
            <ListItemButton
              component={Link as ElementType}
              href={href}
              sx={{ gap: 2 }}
            >
              <ListItemText
                primary={title}
                secondary={details}
                sx={{ minWidth: 0 }}
                slotProps={{
                  primary: { variant: 'body2', noWrap: true },
                  secondary: { variant: 'caption' },
                }}
              />
              <Stack
                direction="row"
                sx={{
                  flexShrink: 0,
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 1,
                  maxWidth: '50%',
                }}
              >
                {value && (
                  <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                    {value}
                  </Typography>
                )}
                {badges?.map(({ label, sx }) => (
                  <Chip key={label} size="small" label={label} sx={sx} />
                ))}
              </Stack>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      {page && count > pageSize && (
        <Pagination
          size="small"
          siblingCount={0}
          count={Math.ceil(count / pageSize)}
          page={page}
          onChange={(_, next) => onPage(next)}
          sx={{ display: 'flex', justifyContent: 'center', py: 1.5 }}
        />
      )}
    </Card>
  );
};

export default DashboardSection;
