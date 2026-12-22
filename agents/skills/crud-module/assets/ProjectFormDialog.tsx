import { router } from '@inertiajs/react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  store,
  update,
} from '@/actions/App/Http/Controllers/ProjectController';
import { FormSelect } from '@/components/form/FormSelect';
import { FormTextField } from '@/components/form/FormTextField';
import { applyServerErrors } from '@/lib/applyServerErrors';
import type { Project, ProjectStatus } from '@/types/project';

interface ProjectFormDialogProps {
  project?: Project;
  onClose: () => void;
}

interface ProjectFormData {
  name: string;
  status: ProjectStatus;
}

const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
];

const ProjectFormDialog = ({ project, onClose }: ProjectFormDialogProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { control, handleSubmit, setError } = useForm<ProjectFormData>({
    defaultValues: {
      name: project?.name ?? '',
      status: project?.status ?? 'active',
    },
  });

  const onSubmit = handleSubmit((data) => {
    router.visit(project ? update(project.id) : store(), {
      data: { ...data },
      preserveScroll: true,
      onStart: () => setIsProcessing(true),
      onSuccess: onClose,
      onError: (errors) => applyServerErrors(errors, setError),
      onFinish: () => setIsProcessing(false),
    });
  });

  return (
    <Dialog
      open
      fullWidth
      maxWidth="sm"
      aria-labelledby="project-form-title"
      onClose={(_, reason) => reason !== 'backdropClick' && onClose()}
    >
      <form onSubmit={onSubmit} noValidate>
        <DialogTitle id="project-form-title">
          {project ? 'Edit project' : 'New project'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <FormTextField
              control={control}
              name="name"
              label="Name"
              required
              autoFocus
              rules={{ required: 'Name is required.' }}
            />
            <FormSelect
              control={control}
              name="status"
              label="Status"
              options={statusOptions}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" loading={isProcessing}>
            {project ? 'Save' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ProjectFormDialog;
