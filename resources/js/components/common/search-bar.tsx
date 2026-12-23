import InputAdornment from '@mui/material/InputAdornment';
import TextField, { TextFieldProps } from '@mui/material/TextField';
import { Search } from '@mui/icons-material';

const SearchBar = (props: TextFieldProps) => {
  return (
    <TextField
      {...props}
      autoComplete="off"
      size="small"
      sx={{
        ...props.sx,
        width: 350
      }}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Search sx={{ fontSize: 16 }} />
            </InputAdornment>
          ),
        },
      }}
    />
  );
};

export default SearchBar;
