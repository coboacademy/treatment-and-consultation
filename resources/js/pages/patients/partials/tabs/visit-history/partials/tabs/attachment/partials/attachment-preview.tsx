import { Download, InsertDriveFile } from '@mui/icons-material';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { lazy, Suspense, useState } from 'react';

import Modal from '@/components/ui/modal/modal';
import type { IPatientAttachment } from '@/interfaces';

type Props = {
  attachment: IPatientAttachment;
  onClose: () => void;
};

const AttachmentImagePreview = lazy(() => import('./attachment-image-preview'));

const AttachmentPreview = ({ attachment, onClose }: Props) => {
  const { id, file_name, file_type } = attachment;
  const fileUrl = route('patients.attachments.view', id);
  const [hasImageError, setHasImageError] = useState(false);

  if (file_type.includes('pdf')) {
    return (
      <Modal open onClose={onClose} title={file_name} fullScreen scroll="paper">
        <Box
          component="iframe"
          title={file_name}
          src={fileUrl}
          sx={{ flex: 1, width: '100%', height: '100%', border: 'none' }}
        />
      </Modal>
    );
  }

  if (file_type.startsWith('image/') && !hasImageError) {
    return (
      <Suspense
        fallback={
          <Modal open onClose={onClose} title={file_name}>
            <CircularProgress aria-label="Loading image preview" sx={{ alignSelf: 'center', my: 3 }} />
          </Modal>
        }
      >
        <AttachmentImagePreview
          fileUrl={fileUrl}
          fileName={file_name}
          onClose={onClose}
          onError={() => setHasImageError(true)}
        />
      </Suspense>
    );
  }

  return (
    <Modal open onClose={onClose} title={file_name} maxWidth="4xl">
      <Box
        sx={{
          py: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box
          sx={{
            alignItems: 'center',
            borderRadius: 2,
            color: 'text.secondary',
            display: 'flex',
            height: 64,
            justifyContent: 'center',
            width: 64,
          }}
        >
          <InsertDriveFile sx={{ fontSize: 32 }} />
        </Box>
        <Typography variant="body2" color="text.secondary">
          Preview unavailable. Download the file to open it.
        </Typography>
        <Button
          variant="outlined"
          startIcon={<Download sx={{ fontSize: 16 }} />}
          component="a"
          href={fileUrl}
          download={file_name}
        >
          Download file
        </Button>
      </Box>
    </Modal>
  );
};

export default AttachmentPreview;
