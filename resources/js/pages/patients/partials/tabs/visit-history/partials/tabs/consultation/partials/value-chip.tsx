import { Chip } from '@mui/material';

type Props = {
  label: string;
  tone?: 'default' | 'normal' | 'note';
};

const VALUE_CHIP_SX = {
  height: 'auto',
  maxWidth: '100%',
  fontSize: '0.78rem',
  fontWeight: 500,
  '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 },
};

const ValueChip = ({ label, tone = 'default' }: Props) => {
  if (tone === 'normal') {
    return (
      <Chip
        size="small"
        label={label}
        color="success"
        variant="outlined"
        sx={VALUE_CHIP_SX}
      />
    );
  }

  if (tone === 'note') {
    return (
      <Chip
        size="small"
        label={label}
        variant="outlined"
        sx={{
          ...VALUE_CHIP_SX,
          fontStyle: 'italic',
          borderColor: 'divider',
          color: 'text.secondary',
        }}
      />
    );
  }

  return (
    <Chip
      size="small"
      label={label}
      variant="outlined"
      sx={{
        ...VALUE_CHIP_SX,
        bgcolor: 'action.hover',
        borderColor: 'divider',
        color: 'text.primary',
      }}
    />
  );
};

export default ValueChip;
