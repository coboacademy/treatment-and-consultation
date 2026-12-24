import { Description, Image, InsertDriveFile } from '@mui/icons-material';

export const getFileMeta = (fileType: string) => {
  if (fileType.startsWith('image/')) {
    return { Icon: Image, color: 'primary.dark', label: 'Image' };
  }

  if (fileType.includes('pdf')) {
    return { Icon: Description, color: 'error.main', label: 'PDF' };
  }

  return { Icon: InsertDriveFile, color: 'text.secondary', label: 'File' };
};

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
