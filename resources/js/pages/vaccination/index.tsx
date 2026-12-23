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
import SearchBar from '@/components/common/search-bar';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePermissions } from '@/hooks/use-permissions';
import { formatDob, formatPhoneNumber } from '@/utils/format';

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
  const { patients, activeVisits, search } = usePage<Props>().props;
  const { can } = usePermissions();
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: '/vaccination',
    searchProp: search,
  });

  const openWorkflow = (patientId: number, visitId?: number) => {
    router.get(
      `/vaccination/patients/${patientId}`,
      visitId ? { visit: visitId } : {},
    );
  };

  const startVisit = (patientId: number) => {
    router.post(`/vaccination/patients/${patientId}/visit`);
  };

  return (
    <>
      <Head title={'Vaccination'} />
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Vaccines color="primary" />
            <Typography variant="h6">{'Vaccination'}</Typography>
          </Stack>
          <SearchBar
            sx={{ width: 360 }}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={'Search patient by name or phone'}
          />
        </Stack>

        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            {'Active visits'}
          </Typography>
          <TableContainer
            component={Paper}
            variant="outlined"
            sx={{ borderRadius: 3 }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{'Patient'}</TableCell>
                  <TableCell>{'Phone'}</TableCell>
                  <TableCell>{'Visit date'}</TableCell>
                  <TableCell>{'Visit type'}</TableCell>
                  <TableCell align="right">{'Actions'}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activeVisits.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      align="center"
                      sx={{ py: 4, color: 'text.secondary' }}
                    >
                      {'No active visits'}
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
                          onClick={() =>
                            visit.patient &&
                            openWorkflow(visit.patient.id, visit.id)
                          }
                        >
                          {'Open workflow'}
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
            {search ? 'Search results' : 'Recent patients'}
          </Typography>
          <TableContainer
            component={Paper}
            variant="outlined"
            sx={{ borderRadius: 3 }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>{'Patient'}</TableCell>
                  <TableCell>{'Phone'}</TableCell>
                  <TableCell>{'Date of birth'}</TableCell>
                  <TableCell align="right">{'Actions'}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {patients.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      align="center"
                      sx={{ py: 4, color: 'text.secondary' }}
                    >
                      {'No results found'}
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
                      <TableCell>
                        {patient.date_of_birth
                          ? formatDob(patient.date_of_birth)
                          : '—'}
                      </TableCell>
                      <TableCell align="right">
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ justifyContent: 'flex-end' }}
                        >
                          {can('create_visit') && (
                            <Button
                              size="small"
                              startIcon={<Plus fontSize="small" />}
                              onClick={() => startVisit(patient.id)}
                            >
                              {'Start visit'}
                            </Button>
                          )}
                          <Button
                            size="small"
                            endIcon={<ArrowForward fontSize="small" />}
                            onClick={() => openWorkflow(patient.id)}
                          >
                            {'Open workflow'}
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
