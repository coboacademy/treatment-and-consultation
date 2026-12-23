import { createSvgIcon } from '@mui/material/utils';

const ConsultationIcon = createSvgIcon(
  <g
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M8 2h8a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-3l-2 2V8H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" />
    <path d="M9.5 5h.01M12 5h.01M14.5 5h.01" />
    <circle cx="6.5" cy="13" r="2.5" />
    <path d="M2 21c0-3 2-5 4.5-5s4.5 2 4.5 5" />
    <circle cx="17.5" cy="13" r="2.5" />
    <path d="M13 21c0-3 2-5 4.5-5s4.5 2 4.5 5" />
  </g>,
  'Consultation',
);

export default ConsultationIcon;
