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
import type { IMedicineInstruction, IPagination } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';
import MedicineInstructionForm from './partials/create-or-edit';

type Props = {
  medicineInstructions: IPagination<IMedicineInstruction>;
  search: string | null;
};

const MedicineInstructionList = ({ medicineInstructions, search }: Props) => {
  const { openModal, openAlert } = useModal();
  const { can } = usePermissions();
  const indexUrl = route('medicine-instructions.index');
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: indexUrl,
    searchProp: search,
  });

  const handlePaginationModelChange = usePagination({
    route: indexUrl,
    search,
  });

  const openMedicineInstructionForm = (
    medicineInstruction?: IMedicineInstruction,
  ) => {
    openModal({
      title: medicineInstruction
        ? `Edit ${medicineInstruction.name}`
        : 'New Medicine Instruction',
      content: (
        <MedicineInstructionForm medicineInstruction={medicineInstruction} />
      ),
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };

  const handleDelete = (medicineInstruction: IMedicineInstruction) => {
    openAlert({
      message: 'Delete Medicine Instruction',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () =>
        router.delete(
          route('medicine-instructions.destroy', medicineInstruction.id),
        ),
    });
  };

  const columns: GridColDef<IMedicineInstruction>[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 220,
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
          can('update_medicine_instruction') && (
            <GridActionsCellItem
              key={`edit-${row.id}`}
              icon={<Edit sx={{ color: 'info.main' }} />}
              label={`Edit ${row.name}`}
              onClick={() => openMedicineInstructionForm(row)}
              showInMenu={false}
            />
          ),
          can('delete_medicine_instruction') && (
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
      <Head title="Medicine Instructions" />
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
          <Typography variant="h5">Medicine Instructions</Typography>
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
              placeholder="Search medicine instructions"
            />
            {can('create_medicine_instruction') && (
              <Button
                onClick={() => openMedicineInstructionForm()}
                variant="contained"
                startIcon={<Add sx={{ fontSize: 16 }} />}
              >
                New Medicine Instruction
              </Button>
            )}
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={medicineInstructions.data}
            columns={columns}
            rowCount={medicineInstructions.total}
            paginationMode="server"
            paginationModel={{
              page: medicineInstructions.current_page - 1,
              pageSize: medicineInstructions.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[medicineInstructions.per_page]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Box>
    </>
  );
};

export default MedicineInstructionList;
