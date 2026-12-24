import { Download, InsertDriveFile } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';

import Modal from '@/components/ui/modal/modal';
import type { IPatientAttachment } from '@/interfaces';

type Props = {
  attachment: IPatientAttachment;
  onClose: () => void;
};

const AttachmentPreview = ({ attachment, onClose }: Props) => {
  const { id, file_name, file_type } = attachment;
  const fileUrl = route('patients.attachments.view', id);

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

  return (
    <Modal open onClose={onClose} title={file_name} maxWidth="4xl">
      {file_type.startsWith('image/') ? (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            bgcolor: 'action.hover',
            borderRadius: 2,
          }}
        >
          <Box
            component="img"
            src={`${fileUrl}#view=FitH`}
            alt={file_name}
            sx={{
              maxWidth: '100%',
              maxHeight: '70vh',
              objectFit: 'contain',
              borderRadius: 2,
            }}
          />
        </Box>
      ) : (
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
            Preview not available for this file type, please download file
            instead.
          </Typography>
          <Button
            variant="outlined"
            startIcon={<Download sx={{ fontSize: 16 }} />}
            component="a"
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download file
          </Button>
        </Box>
      )}
    </Modal>
  );
};

export default AttachmentPreview;
