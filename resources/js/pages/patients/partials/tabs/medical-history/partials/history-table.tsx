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
  type ChipProps,
} from '@mui/material';

import { formatDate } from '@/utils/format';

import {
  getHistoryLabel,
  getSectionFields,
  HISTORY_SECTIONS,
  type HistoryRecord,
  type Section,
} from '../types';
import HistorySource from './history-source';

type Props = {
  patientId: number;
  section: Section;
  records: HistoryRecord[];
  canUpdate: boolean;
  onView: (record: HistoryRecord) => void;
  onEdit: (record: HistoryRecord) => void;
};

const BADGE_COLORS: Record<string, ChipProps['color']> = {
  active: 'success',
  completed: 'success',
  resolved: 'secondary',
  mild: 'info',
  moderate: 'warning',
  severe: 'error',
  critical: 'error',
};

const renderBadge = (key: string) => (
  <Chip
    size="small"
    color={BADGE_COLORS[key] ?? 'default'}
    variant={key === 'critical' ? 'filled' : 'outlined'}
    label={getHistoryLabel(key)}
  />
);

const HistoryTable = ({
  patientId,
  section,
  records,
  canUpdate,
  onView,
  onEdit,
}: Props) => {
  const { nameLabel, dateLabel, clinicianLabel, hasSeverity, hasClinician } =
    getSectionFields(section);

  return (
    <TableContainer
      sx={{
        borderLeft: 1,
        borderRight: 1,
        borderColor: 'divider',
        borderRadius: 1,
        overflow: 'hidden',
      }}
    >
      <Table
        size="small"
        aria-label={HISTORY_SECTIONS[section].label}
        sx={{
          '& .MuiTableCell-root': {
            px: 2,
            py: 1.5,
            borderColor: 'divider',
          },
          '& .MuiTableCell-head': {
            bgcolor: 'action.hover',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            borderTop: 1,
            borderColor: 'divider',
            py: 1,
          },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>{nameLabel}</TableCell>
            <TableCell>{dateLabel}</TableCell>
            <TableCell>Status</TableCell>
            {hasSeverity && <TableCell>Severity</TableCell>}
            {hasClinician && <TableCell>{clinicianLabel}</TableCell>}
            <TableCell>Source</TableCell>
            <TableCell align="right">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {records.map((record) => (
            <TableRow key={record.id} hover>
              <TableCell
                sx={{
                  minWidth: 160,
                  maxWidth: 320,
                  overflowWrap: 'anywhere',
                  fontWeight: 600,
                }}
              >
                {record.name}
                {record.dose && (
                  <Typography component="div" variant="caption">
                    {`Dose ${record.dose}`}
                  </Typography>
                )}
              </TableCell>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                {record.date ? formatDate(record.date) : '—'}
              </TableCell>
              <TableCell>{renderBadge(record.status)}</TableCell>
              {hasSeverity && (
                <TableCell>
                  {record.severity ? renderBadge(record.severity) : '—'}
                </TableCell>
              )}
              {hasClinician && (
                <TableCell sx={{ overflowWrap: 'anywhere', minWidth: 100 }}>
                  {record.clinician || '—'}
                </TableCell>
              )}
              <TableCell>
                <HistorySource patientId={patientId} record={record} />
              </TableCell>
              <TableCell>
                <Stack
                  direction="row"
                  sx={{ gap: 1, justifyContent: 'flex-end' }}
                >
                  <Button
                    size="small"
                    variant="outlined"
                    color="secondary"
                    onClick={() => onView(record)}
                  >
                    View Details
                  </Button>
                  {record.editable && canUpdate && (
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => onEdit(record)}
                    >
                      Edit
                    </Button>
                  )}
                </Stack>
              </TableCell>
            </TableRow>
          ))}
          {records.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={5 + Number(hasSeverity) + Number(hasClinician)}
                align="center"
              >
                <Typography
                  variant="body2"
                  sx={{ py: 5, color: 'text.secondary' }}
                >
                  No records yet
                </Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default HistoryTable;
