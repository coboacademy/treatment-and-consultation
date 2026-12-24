import { Box, Card, Stack, Typography } from '@mui/material';
import { useId, type ReactNode } from 'react';

import { PANEL_SX } from './panel';

type Props = {
  title: string;
  period: string;
  legend?: ReactNode;
  emptyText: string;
  isEmpty: boolean;
  columns: string[];
  rows: string[][];
  children: ReactNode;
};

const VISUALLY_HIDDEN_SX = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

const ChartPanel = ({
  title,
  period,
  legend,
  emptyText,
  isEmpty,
  columns,
  rows,
  children,
}: Props) => {
  const headingId = useId();

  return (
    <Card
      component="section"
      aria-labelledby={headingId}
      sx={{ ...PANEL_SX, position: 'relative', height: '100%', p: 2 }}
    >
      <Stack
        direction="row"
        sx={{
          mb: 2,
          flexWrap: 'wrap',
          alignItems: 'baseline',
          columnGap: 1,
        }}
      >
        <Typography
          id={headingId}
          variant="subtitle1"
          component="h2"
          sx={{ fontWeight: 'medium' }}
        >
          {title}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {period}
        </Typography>
        {!isEmpty && legend}
      </Stack>
      {isEmpty ? (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {emptyText}
        </Typography>
      ) : (
        <>
          {children}
          <Box component="table" sx={VISUALLY_HIDDEN_SX}>
            <caption>{`${title}, ${period}`}</caption>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([heading, ...values]) => (
                <tr key={heading}>
                  <th scope="row">{heading}</th>
                  {values.map((value, index) => (
                    <td key={columns[index + 1]}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Box>
        </>
      )}
    </Card>
  );
};

export default ChartPanel;
