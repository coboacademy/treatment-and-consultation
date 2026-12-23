import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit, Visibility } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
  type GridRenderCellParams,
} from '@mui/x-data-grid';

import { useModal } from '@/components/ui/modal';
import SearchBar from '@/components/common/search-bar';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPagination, IPatient } from '@/interfaces';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import PatientForm from './partials/create-or-edit';

type Props = {
  patients: IPagination<IPatient>;
  search: string | null;
};

const getKhmerName = (patient: IPatient) =>
  `${patient.khmer_first_name} ${patient.khmer_last_name}`;

const renderOptionalText = ({
  value,
}: GridRenderCellParams<IPatient, string | null>) =>
  value ?? (
    <Typography component="span" color="text.disabled">
      &mdash;
    </Typography>
  );

const PatientList = ({ patients, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('patients.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openPatientForm = (patient?: IPatient) => {
    openModal({
      title: patient ? `Edit ${getKhmerName(patient)}` : 'New Patient',
      content: <PatientForm patient={patient} />,
      config: { preventClickAway: true, maxWidth: '4xl' },
    });
  };

  const handleDelete = (patient: IPatient) => {
    openAlert({
      message: `Delete ${getKhmerName(patient)}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete patient',
      onConfirm: () => router.delete(route('patients.destroy', patient.id)),
    });
  };

  const columns: GridColDef<IPatient>[] = [
    {
      field: 'khmer_name',
      headerName: 'Khmer Name',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) => getKhmerName(row),
    },
    {
      field: 'english_name',
      headerName: 'English Name',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) =>
        row.first_name
          ? `${row.first_name} ${row.last_name ?? ''}`.trim()
          : null,
      renderCell: renderOptionalText,
    },
    {
      field: 'phone_number',
      headerName: 'Phone',
      flex: 1,
      minWidth: 160,
      renderCell: ({ row }) => formatPhoneNumber(row.phone_number),
    },
    {
      field: 'gender',
      headerName: 'Gender',
      flex: 1,
      minWidth: 90,
      renderCell: ({ row }) => {
        const isMale = row.gender === 'male';

        return (
          <Typography
            component="span"
            color={isMale ? 'info.main' : 'error.main'}
          >
            {isMale ? 'Male' : 'Female'}
          </Typography>
        );
      },
    },
    {
      field: 'date_of_birth',
      headerName: 'DOB',
      flex: 1,
      minWidth: 130,
      valueGetter: (_value, row) => formatDob(row.date_of_birth),
    },
    {
      field: 'blood_group',
      headerName: 'Blood Group',
      flex: 1,
      minWidth: 110,
      renderCell: renderOptionalText,
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          <GridActionsCellItem
            key={`view-${row.id}`}
            icon={<Visibility sx={{ color: 'text.secondary' }} />}
            label={`View ${row.khmer_first_name}`}
            onClick={() => router.visit(route('patients.show', row.id))}
            showInMenu={false}
          />,
          can('update_patient') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.khmer_first_name}`}
              onClick={() => openPatientForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_patient') && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete ${row.khmer_first_name}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Head title="Patient List" />
      <Box
        sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="h5">Patient List</Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <SearchBar
              sx={{ width: 350 }}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search patients"
            />
            {can('create_patient') && (
              <Button
                onClick={() => openPatientForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Patient
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={patients.data}
            columns={columns}
            rowCount={patients.total}
            paginationMode="server"
            paginationModel={{
              page: patients.current_page - 1,
              pageSize: patients.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[patients.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default PatientList;
