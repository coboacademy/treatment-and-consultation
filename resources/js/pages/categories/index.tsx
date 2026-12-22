import { usePage, router } from '@inertiajs/react';
import { Head } from '@inertiajs/react';
import { useModal } from '@/components/modal';
import { Edit as Pencil, Add as Plus } from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import CategoryForm from './partials/createOrEdit';
import { ICategory } from '@/interfaces/ICategory';
import {
  DataGrid,
  type GridColDef,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { usePagination } from '@/hooks/usePagination';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import SearchBar from '@/components/searchBar';
import { formatCreatedDateTime } from '@/utils/date';
import { Box, Typography, Button, Stack } from '@mui/material';
import { IPagination } from '@/interfaces/IPagination';
const Category = () => {
  const { openModal, openAlert } = useModal();
  const { categories, search: searchProp } = usePage<{
    categories: IPagination<ICategory>;
    search: string | null;
  }>().props;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/settings/categories',
    searchProp,
  });
  const handlePaginationModelChange = usePagination({
    route: '/settings/categories',
    search: searchProp,
  });
  const handleCreate = () => {
    openModal({
      title: 'New Category',
      content: <CategoryForm />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };
  const handleEdit = (category: ICategory) => {
    openModal({
      title: 'Edit Category',
      content: <CategoryForm category={category} />,
      config: { preventClickAway: true, maxWidth: 'sm' },
    });
  };
  const handleDelete = (category: ICategory) => {
    openAlert({
      message: 'Delete this category?',
      description: 'This action cannot be undone.',
      variant: 'danger',
      confirmLabel: 'Delete',
      onConfirm: () => router.delete(`/settings/categories/${category.id}`),
    });
  };
  const columns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Name',
      flex: 1,
      minWidth: 180,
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
      valueGetter: (_value, row: ICategory) =>
        formatCreatedDateTime(row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 150,
      getActions: (params) => [
        <GridActionsCellItem
          key={`edit-${params.id}`}
          icon={<Pencil sx={{ color: 'info.main' }} />}
          label={'Edit {{name}}'.replace('{{name}}', String(params.row.name))}
          onClick={() => handleEdit(params.row as ICategory)}
          showInMenu={false}
        />,
        <GridActionsCellItem
          key={`delete-${params.id}`}
          icon={<DeleteIcon sx={{ color: 'error.main' }} />}
          label={'Delete {{name}}'.replace('{{name}}', String(params.row.name))}
          onClick={() => handleDelete(params.row as ICategory)}
          showInMenu={false}
        />,
      ],
    },
  ];
  return (
    <>
      <Head title={'Categories'} />
      <Stack sx={{ p: 4, height: '100%' }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="h5">{'Categories'}</Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <SearchBar
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={'Search category'}
            />
            <Button
              onClick={handleCreate}
              variant="contained"
              startIcon={<Plus sx={{ fontSize: 16 }} />}
            >
              {'New'}
            </Button>
          </Box>
        </Box>

        <Box sx={{ flex: 1, mt: 3, minHeight: 0 }}>
          <DataGrid
            rows={categories.data}
            columns={columns}
            rowCount={categories.total}
            paginationMode="server"
            paginationModel={{
              page: categories.current_page - 1,
              pageSize: categories.per_page,
            }}
            onPaginationModelChange={handlePaginationModelChange}
            pageSizeOptions={[20]}
            disableRowSelectionOnClick
            sx={{ height: '100%' }}
          />
        </Box>
      </Stack>
    </>
  );
};
export default Category;
