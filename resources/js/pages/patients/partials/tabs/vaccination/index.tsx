import { Box, Button, Typography } from '@mui/material';
import { usePage, router } from '@inertiajs/react';
import { useModal } from '@/components/modal';
import {
  Add as Plus,
  Badge as IdCard,
  Edit as Pencil,
  Vaccines,
} from '@mui/icons-material';
import DeleteIcon from '@mui/icons-material/Delete';
import VaccinationForm from './partials/vaccinationForm';
import VaccineCard from '@/pages/patients/partials/tabs/VaccineCard';
import { IPatient } from '@/interfaces/IPatient';
import {
  IPatientVaccination,
  IVaccineCardItem,
  IVaccinationAlert,
  IVaccineOption,
} from '@/interfaces/IPatientVaccination';
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
  GridActionsCellItem,
} from '@mui/x-data-grid';
import { usePagination } from '@/hooks/usePagination';
import { useTranslation } from 'react-i18next';

interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number;
  to: number;
}

interface VaccinationTabProps {
  patient: IPatient;
}

const VaccinationTab = ({ patient }: VaccinationTabProps) => {
  return (
    <Box>
      Vaccination Tab
    </Box>
  );
};

export default VaccinationTab;
