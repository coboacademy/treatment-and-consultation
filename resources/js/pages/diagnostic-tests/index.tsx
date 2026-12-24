import { Head, router } from '@inertiajs/react';
import { Add, Delete, Edit } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';

import SearchBar from '@/components/common/search-bar';
import { useModal } from '@/components/ui/modal';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePagination } from '@/hooks/use-pagination';
import { usePermissions } from '@/hooks/use-permissions';
import type { IDiagnosticTest, IPagination } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';
import DiagnosticTestForm from './partials/create-or-edit';

type Props = {
  diagnosticTests: IPagination<IDiagnosticTest>;
  search: string | null;
};

const DiagnosticTestList = ({ diagnosticTests, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('diagnostic-tests.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openDiagnosticTestForm = (diagnosticTest?: IDiagnosticTest) => {
    openModal({
      title: diagnosticTest ? `Edit ${diagnosticTest.name}` : 'New Diagnostic Test',
      content: <DiagnosticTestForm diagnosticTest={diagnosticTest} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleDelete = (diagnosticTest: IDiagnosticTest) => {
    openAlert({
      message: `Delete ${diagnosticTest.name}?`,
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete diagnostic test',
      onConfirm: () =>
        router.delete(route('diagnostic-tests.destroy', diagnosticTest.id)),
    });
  };

  const columns: GridColDef<IDiagnosticTest>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
    },
    {
      field: 'price',
      headerName: 'Price',
      flex: 1,
      minWidth: 120,
      valueGetter: (_value, row) => `$${row.price.toFixed(2)}`,
    },
    {
      field: 'description',
      headerName: 'Description',
      flex: 1,
      minWidth: 220,
    },
    {
      field: 'created_at',
      headerName: 'Created',
      flex: 1,
      minWidth: 180,
      valueGetter: (_value, row) => formatCreatedDateTime(row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: ({ row }) =>
        [
          can('update_diagnostic_test') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openDiagnosticTestForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_diagnostic_test') && (
            <GridActionsCellItem
              key={`delete-${row.id}`}
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete ${row.name}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Head title="Diagnostic Tests" />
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
          <Typography variant="h5">Diagnostic Tests</Typography>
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
              placeholder="Search diagnostic tests"
            />
            {can('create_diagnostic_test') && (
              <Button
                onClick={() => openDiagnosticTestForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Diagnostic Test
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={diagnosticTests.data}
            columns={columns}
            rowCount={diagnosticTests.total}
            paginationMode="server"
            paginationModel={{
              page: diagnosticTests.current_page - 1,
              pageSize: diagnosticTests.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[diagnosticTests.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default DiagnosticTestList;
