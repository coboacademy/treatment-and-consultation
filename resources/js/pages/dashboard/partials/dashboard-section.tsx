import { Link } from '@inertiajs/react';
import {
  Box,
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
import { useId, useState, type ElementType } from 'react';

import type { StatusBadge } from '@/config/status-badges';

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
  title: string;
  emptyText: string;
  rows: DashboardRow[];
};

const VISIBLE_ROWS = 5;

const DashboardSection = ({ title, emptyText, rows }: Props) => {
  const headingId = useId();
  const listId = useId();
  const [isExpanded, setIsExpanded] = useState(false);

  const canExpand = rows.length > VISIBLE_ROWS;
  const visibleRows = isExpanded ? rows : rows.slice(0, VISIBLE_ROWS);

  return (
    <Card component="section" aria-labelledby={headingId} sx={PANEL_SX}>
      <Typography
        id={headingId}
        variant="subtitle1"
        component="h2"
        sx={{ px: 2, pt: 2, pb: 1, fontWeight: 'medium' }}
      >
        {title}
      </Typography>
      {rows.length === 0 ? (
        <Typography
          variant="body2"
          sx={{ px: 2, pb: 2, color: 'text.secondary' }}
        >
          {emptyText}
        </Typography>
      ) : (
        <List id={listId} disablePadding>
          {visibleRows.map(({ id, href, title, details, value, badges }) => (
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
      )}
      {canExpand && (
        <Box sx={{ p: 1 }}>
          <Button
            fullWidth
            size="small"
            variant="text"
            aria-expanded={isExpanded}
            aria-controls={listId}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Show less' : `Show all ${rows.length}`}
          </Button>
        </Box>
      )}
    </Card>
  );
};

export default DashboardSection;
