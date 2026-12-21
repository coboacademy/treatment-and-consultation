import { Head, router, usePage } from '@inertiajs/react';
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Add as Plus, ArrowForward, Vaccines } from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import SearchBar from '@/components/searchBar';
import { useDebouncedSearch } from '@/hooks/useDebouncedSearch';
import { formatDob } from '@/utils/date';
import { formatPhoneNumber } from '@/utils/phone';

type PatientRow = {
  id: number;
  khmer_first_name: string;
  khmer_last_name: string;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  date_of_birth: string | null;
  gender: string | null;
};

type ActiveVisit = {
  id: number;
  type: string;
  visit_date: string | null;
  patient: PatientRow | null;
};

type Props = {
  search: string;
  patients: PatientRow[];
  activeVisits: ActiveVisit[];
};

const VaccinationIndex = () => {
  const { t } = useTranslation();
  const { patients, activeVisits, search } = usePage<Props>().props;
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/vaccination',
    searchProp: search,
  });

  const openWorkflow = (patientId: number, visitId?: number) => {
    router.get(`/vaccination/patients/${patientId}`, visitId ? { visit: visitId } : {});
  };

  const startVisit = (patientId: number) => {
    router.post(`/vaccination/patients/${patientId}/visit`);
  };

  return (
    <>
      <Head title={t('patients.vaccination.title')} />
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Vaccines color="primary" />
            <Typography variant="h6">{t('patients.vaccination.title')}</Typography>
          </Stack>
          <SearchBar
            sx={{ width: 360 }}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={t('patients.vaccination.searchPlaceholder')}
          />
        </Stack>

        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            {t('patients.vaccination.activeVisits')}
          </Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('patients.vaccination.patient')}</TableCell>
                  <TableCell>{t('patients.vaccination.phone')}</TableCell>
                  <TableCell>{t('patients.vaccination.visitDate')}</TableCell>
                  <TableCell>{t('patients.vaccination.visitType')}</TableCell>
                  <TableCell align="right">{t('patients.vaccination.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activeVisits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      {t('patients.vaccination.noActiveVisits')}
                    </TableCell>
                  </TableRow>
                ) : (
                  activeVisits.map((visit) => (
                    <TableRow key={visit.id} hover>
                      <TableCell>
                        {visit.patient
                          ? `${visit.patient.khmer_first_name} ${visit.patient.khmer_last_name}`
                          : '—'}
                      </TableCell>
                      <TableCell>
                        {formatPhoneNumber(visit.patient?.phone_number) || '—'}
                      </TableCell>
                      <TableCell>{visit.visit_date ?? '—'}</TableCell>
                      <TableCell>
                        <Chip size="small" label={visit.type} />
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          endIcon={<ArrowForward fontSize="small" />}
                          onClick={() => visit.patient && openWorkflow(visit.patient.id, visit.id)}
                        >
                          {t('patients.vaccination.openWorkflow')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            {search ? t('patients.vaccination.searchResults') : t('patients.vaccination.recentPatients')}
          </Typography>
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{t('patients.vaccination.patient')}</TableCell>
                  <TableCell>{t('patients.vaccination.phone')}</TableCell>
                  <TableCell>{t('patients.vaccination.dob')}</TableCell>
                  <TableCell align="right">{t('patients.vaccination.actions')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {patients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      {t('common.noResults')}
                    </TableCell>
                  </TableRow>
                ) : (
                  patients.map((patient) => (
                    <TableRow key={patient.id} hover>
                      <TableCell>
                        <Typography variant="body2">
                          {patient.khmer_first_name} {patient.khmer_last_name}
                        </Typography>
                        {(patient.first_name || patient.last_name) && (
                          <Typography variant="caption" color="text.secondary">
                            {patient.first_name} {patient.last_name}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {formatPhoneNumber(patient.phone_number) || '—'}
                      </TableCell>
                      <TableCell>{patient.date_of_birth ? formatDob(patient.date_of_birth) : '—'}</TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                          <Button
                            size="small"
                            startIcon={<Plus fontSize="small" />}
                            onClick={() => startVisit(patient.id)}
                          >
                            {t('patients.vaccination.startVisit')}
                          </Button>
                          <Button
                            size="small"
                            endIcon={<ArrowForward fontSize="small" />}
                            onClick={() => openWorkflow(patient.id)}
                          >
                            {t('patients.vaccination.openWorkflow')}
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Box>
    </>
  );
};

export default VaccinationIndex;
