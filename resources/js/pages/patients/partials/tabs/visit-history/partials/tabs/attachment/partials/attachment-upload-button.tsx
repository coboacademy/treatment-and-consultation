import { router } from '@inertiajs/react';
import { Add } from '@mui/icons-material';
import { Button, CircularProgress } from '@mui/material';
import { useRef, useState, type ChangeEvent } from 'react';

import { useToast } from '@/components/ui/toast';

type Props = {
  patientId: number;
  visitId?: number;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  'jpg',
  'jpeg',
  'jpe',
  'png',
  'gif',
  'webp',
  'bmp',
  'svg',
  'tif',
  'tiff',
  'heic',
  'heif',
  'avif',
  'ico',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'odt',
  'ods',
  'odp',
  'rtf',
  'csv',
  'txt',
  'md',
  'json',
  'xml',
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
];

const ACCEPTED_FILES = ALLOWED_EXTENSIONS.map(
  (extension) => `.${extension}`,
).join(',');

const getFileError = (file: File) => {
  if (file.size > MAX_FILE_SIZE) {
    return 'The file is too large. Maximum allowed size is 20 MB.';
  }

  if (!file.type && !file.name.includes('.')) {
    return 'Unrecognized file. Please choose a file with a known extension.';
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (!ALLOWED_EXTENSIONS.includes(extension)) {
    return 'This file type is not supported. Allowed types: images (JPG, JPEG, PNG, GIF, WEBP, BMP, SVG, TIFF, HEIC, AVIF), PDF, Office/OpenDocument files, CSV, TXT, MD, JSON, XML, and archives (ZIP, RAR, 7Z, TAR, GZ).';
  }

  return null;
};

const AttachmentUploadButton = ({ patientId, visitId }: Props) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFile = (file: File) => {
    const formData = new FormData();
    formData.append('file', file);

    if (visitId) {
      formData.append('visit_id', String(visitId));
    }

    router.post(route('patients.attachments.upload', patientId), formData, {
      onStart: () => setIsUploading(true),
      onError: (errors) => {
        toast(Object.values(errors).join(', ') || 'Failed to upload file', {
          variant: 'error',
        });
      },
      onFinish: () => setIsUploading(false),
    });
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const fileError = getFileError(file);

    if (fileError) {
      toast(fileError, { variant: 'error' });
    } else {
      uploadFile(file);
    }

    event.target.value = '';
  };

  return (
    <>
      <Button
        variant="contained"
        startIcon={
          isUploading ? (
            <CircularProgress size={16} />
          ) : (
            <Add sx={{ fontSize: 16 }} />
          )
        }
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
      >
        {isUploading ? 'Uploading…' : 'New Attachment'}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FILES}
        onChange={handleFileChange}
        hidden
        disabled={isUploading}
      />
    </>
  );
};

export default AttachmentUploadButton;
