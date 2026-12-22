import { Form, Head, router } from '@inertiajs/react';
import Add from '@mui/icons-material/Add';
import Delete from '@mui/icons-material/Delete';
import Edit from '@mui/icons-material/Edit';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';
import { useState } from 'react';
import {
  destroy,
  index,
} from '@/actions/App/Http/Controllers/ProjectController';
import type { Paginated, Project } from '@/types/project';
import ProjectFormDialog from './Partials/ProjectFormDialog';

interface ProjectListProps {
  projects: Paginated<Project>;
  search: string | null;
}

const ProjectList = ({ projects, search }: ProjectListProps) => {
  // null = closed, 'new' = create, Project = edit
  const [editing, setEditing] = useState<Project | 'new' | null>(null);

  const handleDelete = (project: Project) => {
    // Use the project's confirm dialog instead if it has one.
    if (window.confirm(`Delete ${project.name}?`)) {
      router.delete(destroy.url(project.id), { preserveScroll: true });
    }
  };

  const columns: GridColDef<Project>[] = [
    { field: 'name', headerName: 'Name', flex: 1, minWidth: 200 },
    {
      field: 'status',
      headerName: 'Status',
      width: 130,
      renderCell: ({ row }) => (
        <Chip
          size="small"
          variant="outlined"
          label={row.status === 'active' ? 'Active' : 'Archived'}
          color={row.status === 'active' ? 'success' : 'default'}
        />
      ),
    },
    {
      field: 'created_at',
      headerName: 'Created',
      width: 160,
      valueFormatter: (value: string) => new Date(value).toLocaleDateString(),
    },
    {
      field: 'actions',
      type: 'actions',
      width: 100,
      getActions: ({ row }) => [
        <GridActionsCellItem
          key="edit"
          icon={<Edit />}
          label={`Edit ${row.name}`}
          onClick={() => setEditing(row)}
        />,
        <GridActionsCellItem
          key="delete"
          icon={<Delete />}
          label={`Delete ${row.name}`}
          onClick={() => handleDelete(row)}
        />,
      ],
    },
  ];

  return (
    <>
      <Head title="Projects" />

      <Stack spacing={2.5} sx={{ p: { xs: 2, md: 3 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between' }}
        >
          <Typography variant="h5" component="h1">
            Projects
          </Typography>

          <Stack direction="row" spacing={1}>
            <Form
              action={index()}
              options={{ preserveState: true, replace: true }}
            >
              <TextField
                name="search"
                type="search"
                size="small"
                label="Search projects"
                defaultValue={search ?? ''}
              />
            </Form>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setEditing('new')}
            >
              New project
            </Button>
          </Stack>
        </Stack>

        <DataGrid
          rows={projects.data}
          columns={columns}
          rowCount={projects.total}
          paginationMode="server"
          paginationModel={{
            page: projects.current_page - 1,
            pageSize: projects.per_page,
          }}
          onPaginationModelChange={({ page }) =>
            router.get(
              index.url(),
              { ...(search ? { search } : {}), page: page + 1 },
              { preserveState: true, replace: true },
            )
          }
          pageSizeOptions={[projects.per_page]}
          disableColumnSorting
          disableColumnFilter
          disableRowSelectionOnClick
          localeText={{ noRowsLabel: 'No projects found.' }}
        />
      </Stack>

      {editing && (
        <ProjectFormDialog
          project={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
};

export default ProjectList;
