import { router, usePage } from '@inertiajs/react';
import { Delete, Visibility } from '@mui/icons-material';
import { Box, Typography } from '@mui/material';
import {
  DataGrid,
  GridActionsCellItem,
  type GridColDef,
} from '@mui/x-data-grid';
import { useState } from 'react';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPatientAttachment, IVisitWithMetaData } from '@/interfaces';
import { formatCreatedDateTime } from '@/utils/format';

import { renderOptionalText } from '../../render-optional-text';
import { formatFileSize, getFileMeta } from './partials/attachment-file';
import AttachmentPreview from './partials/attachment-preview';
import AttachmentUploadButton from './partials/attachment-upload-button';

type Props = {
  patientId: number;
  selectedVisit: IVisitWithMetaData | null;
};

const renderFileName = ({ file_name, file_type }: IPatientAttachment) => {
  const { Icon, color } = getFileMeta(file_type);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minWidth: 0,
        height: '100%',
      }}
    >
      <Box
        sx={{
          width: 36,
          height: 36,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color,
        }}
      >
        <Icon sx={{ fontSize: 20 }} />
      </Box>
      <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>
        {file_name}
      </Typography>
    </Box>
  );
};

const AttachmentsTab = ({ patientId, selectedVisit }: Props) => {
  const { openAlert } = useModal();
  const { can } = usePermissions();
  const { attachments } = usePage<{ attachments: IPatientAttachment[] }>()
    .props;
  const [preview, setPreview] = useState<IPatientAttachment | null>(null);

  const handleDelete = (attachment: IPatientAttachment) => {
    openAlert({
      message: 'Delete this attachment?',
      description: 'This action cannot be undone.',
      details: [
        { label: 'File', value: attachment.file_name },
        { label: 'Date', value: formatCreatedDateTime(attachment.created_at) },
      ],
      variant: 'danger',
      confirmLabel: 'Delete attachment',
      onConfirm: () =>
        router.delete(
          route('patients.attachments.destroy', [patientId, attachment.id]),
        ),
    });
  };

  const columns: GridColDef<IPatientAttachment>[] = [
    {
      field: 'file_name',
      headerName: 'File',
      flex: 1,
      minWidth: 250,
      renderCell: ({ row }) => renderFileName(row),
    },
    {
      field: 'file_type',
      headerName: 'Type',
      flex: 1,
      minWidth: 110,
      renderCell: ({ row }) => getFileMeta(row.file_type).label,
    },
    {
      field: 'file_size',
      headerName: 'Size',
      flex: 1,
      minWidth: 100,
      renderCell: ({ row }) => formatFileSize(row.file_size),
    },
    {
      field: 'uploaded_by',
      headerName: 'Uploaded By',
      flex: 1,
      minWidth: 140,
      renderCell: ({ row }) => renderOptionalText(row.uploaded_by?.name),
    },
    {
      field: 'created_at',
      headerName: 'Date',
      flex: 1,
      minWidth: 120,
      renderCell: ({ row }) => formatCreatedDateTime(row.created_at),
    },
    {
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 110,
      getActions: ({ row }) =>
        [
          <GridActionsCellItem
            key="view"
            icon={<Visibility sx={{ color: 'text.secondary' }} />}
            label={`Preview ${row.file_name}`}
            onClick={() => setPreview(row)}
            showInMenu={false}
          />,
          can('delete_attachment') && (
            <GridActionsCellItem
              key="delete"
              icon={<Delete sx={{ color: 'error.main' }} />}
              label={`Delete ${row.file_name}`}
              onClick={() => handleDelete(row)}
              showInMenu={false}
            />
          ),
        ].filter((action) => action !== false),
    },
  ];

  return (
    <>
      <Box
        sx={{
          mb: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="h6">
          Attachments for this patient belong to selected visit
        </Typography>
        {can('create_attachment') && (
          <AttachmentUploadButton
            patientId={patientId}
            visitId={selectedVisit?.id}
          />
        )}
      </Box>

      <DataGrid
        rows={attachments}
        columns={columns}
        pageSizeOptions={[10, 25, 50]}
        disableRowSelectionOnClick
        autoHeight
      />

      {preview && (
        <AttachmentPreview
          attachment={preview}
          onClose={() => setPreview(null)}
        />
      )}
    </>
  );
};

export default AttachmentsTab;
