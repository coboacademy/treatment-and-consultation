import { Head, router } from '@inertiajs/react';
import { Add, ChevronLeft, ChevronRight } from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';

import AppointmentForm from '@/components/appointments/appointment-form';
import AppointmentGrid from '@/components/appointments/appointment-grid';
import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { APPOINTMENT_STATUS } from '@/config/status-badges';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IAppointment, IDoctor, IPagination } from '@/interfaces';
import { DATE_DISPLAY_FORMAT } from '@/utils/format';

type Props = {
  appointments: IPagination<IAppointment>;
  doctors: IDoctor[];
  today: string;
  search: string | null;
  date: string | null;
  status: string | null;
  doctor: number | null;
};

type Filters = {
  date: string;
  status?: string;
  doctor?: string | number;
};

const ALL_DATES = 'all';

const AppointmentList = ({
  appointments,
  doctors,
  today,
  search,
  date,
  status,
  doctor,
}: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('appointments.index');
  const filters: Filters = {
    date: date ?? ALL_DATES,
    ...(status && { status }),
    ...(doctor && { doctor }),
  };
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
    extraParams: filters,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
    extraParams: filters,
  });

  const applyFilters = (changes: Partial<Filters>) => {
    const params = { search: searchTerm, ...filters, ...changes };

    router.get(
      indexUrl,
      Object.fromEntries(Object.entries(params).filter(([, value]) => value)),
      { preserveState: true, replace: true },
    );
  };

  const changeDay = (days: number) =>
    applyFilters({
      date: dayjs(date ?? today)
        .add(days, 'day')
        .format('YYYY-MM-DD'),
    });

  const openAppointmentForm = () => {
    openModal({
      title: 'New Appointment',
      content: (
        <AppointmentForm mode="create" doctors={doctors} today={today} />
      ),
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };

  return (
    <>
      <Head title="Appointment List" />
      <Box
        sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Typography variant="h5">Appointment List</Typography>
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <SearchBar
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search appointments"
            />
            {can('create_appointment') && (
              <Button
                onClick={openAppointmentForm}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Appointment
              </Button>
            )}
          </Box>
        </Box>

        <Box
          sx={{
            mt: 2,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <IconButton
            aria-label="Previous day"
            disabled={!date}
            onClick={() => changeDay(-1)}
          >
            <ChevronLeft />
          </IconButton>
          <DatePicker
            value={date ? dayjs(date) : null}
            format={DATE_DISPLAY_FORMAT}
            onAccept={(value) =>
              applyFilters({
                date: value?.isValid() ? value.format('YYYY-MM-DD') : ALL_DATES,
              })
            }
            slotProps={{
              textField: {
                size: 'small',
                slotProps: { htmlInput: { 'aria-label': 'Filter by date' } },
                sx: { width: 180 },
              },
            }}
          />
          <IconButton
            aria-label="Next day"
            disabled={!date}
            onClick={() => changeDay(1)}
          >
            <ChevronRight />
          </IconButton>
          <Button
            variant={date === today ? 'subtle' : 'outlined'}
            color="secondary"
            aria-pressed={date === today}
            onClick={() => applyFilters({ date: today })}
          >
            Today
          </Button>
          <Button
            variant={date ? 'outlined' : 'subtle'}
            color="secondary"
            aria-pressed={!date}
            onClick={() => applyFilters({ date: ALL_DATES })}
          >
            All dates
          </Button>
          <TextField
            select
            value={doctor ?? ''}
            onChange={(e) => applyFilters({ doctor: e.target.value })}
            slotProps={{
              select: { displayEmpty: true },
              htmlInput: { 'aria-label': 'Filter by doctor' },
            }}
            sx={{ width: 180 }}
          >
            <MenuItem value="">All doctors</MenuItem>
            {doctors.map(({ id, name }) => (
              <MenuItem key={id} value={id}>
                {name}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            value={status ?? ''}
            onChange={(e) => applyFilters({ status: e.target.value })}
            slotProps={{
              select: { displayEmpty: true },
              htmlInput: { 'aria-label': 'Filter by status' },
            }}
            sx={{ width: 150 }}
          >
            <MenuItem value="">All statuses</MenuItem>
            {Object.entries(APPOINTMENT_STATUS).map(([value, { label }]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <AppointmentGrid
            appointments={appointments.data}
            doctors={doctors}
            today={today}
            rowCount={appointments.total}
            paginationMode="server"
            paginationModel={{
              page: appointments.current_page - 1,
              pageSize: appointments.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[appointments.per_page]}
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default AppointmentList;
