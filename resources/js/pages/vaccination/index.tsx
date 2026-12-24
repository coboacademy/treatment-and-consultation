import { Head, router } from '@inertiajs/react';
import { Add, ArrowForward, Vaccines } from '@mui/icons-material';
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

import SearchBar from '@/components/common/search-bar';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { usePermissions } from '@/hooks/use-permissions';
import type { IPatient } from '@/interfaces';
import { formatVaccinationDate, formatPhoneNumber } from '@/utils/format';
import { getKhmerName } from '@/utils/helpers';

type VisitPatient = Pick<
  IPatient,
  | 'id'
  | 'khmer_first_name'
  | 'khmer_last_name'
  | 'first_name'
  | 'last_name'
  | 'phone_number'
>;

type ActiveVisit = {
  id: number;
  type: string;
  visit_date: string;
  patient: VisitPatient | null;
};

type Props = {
  search: string | null;
  patients: (VisitPatient & Pick<IPatient, 'date_of_birth' | 'gender'>)[];
  activeVisits: ActiveVisit[];
};

const VaccinationIndex = ({ search, patients, activeVisits }: Props) => {
  const { can } = usePermissions();
  const { searchTerm, setSearchTerm } = useDebouncedSearch({
    route: route('vaccination.index'),
    searchProp: search,
  });

  const openWorkflow = (patientId: number, visitId?: number) => {
    router.get(
      route('vaccination.workflow', patientId),
      visitId ? { visit: visitId } : {},
    );
  };

  return (
    <>
      <Head title="Vaccination" />
      <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Vaccines color="primary" />
            <Typography variant="h5">Vaccination</Typography>
          </Stack>
          <SearchBar
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search patient by name or phone"
          />
        </Stack>

        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            Active visits
          </Typography>
          <TableContainer
            component={Paper}
            variant="outlined"
            sx={{ borderRadius: 3 }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Patient</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell>Visit date</TableCell>
                  <TableCell>Visit type</TableCell>
                  <TableCell align="right">Actions</TableCell>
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
                      No active visits
                    </TableCell>
                  </TableRow>
                ) : (
                  activeVisits.map((visit) => (
                    <TableRow key={visit.id} hover>
                      <TableCell>
                        {visit.patient ? getKhmerName(visit.patient) : '—'}
                      </TableCell>
                      <TableCell>
                        {formatPhoneNumber(visit.patient?.phone_number) || '—'}
                      </TableCell>
                      <TableCell>{formatVaccinationDate(visit.visit_date)}</TableCell>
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
                          Open workflow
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
                  <TableCell>Patient</TableCell>
                  <TableCell>Phone</TableCell>
                  <TableCell>Date of birth</TableCell>
                  <TableCell align="right">Actions</TableCell>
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
                      No results found
                    </TableCell>
                  </TableRow>
                ) : (
                  patients.map((patient) => (
                    <TableRow key={patient.id} hover>
                      <TableCell>
                        <Typography variant="body2">
                          {getKhmerName(patient)}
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
                          ? formatVaccinationDate(patient.date_of_birth)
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
                              startIcon={<Add fontSize="small" />}
                              onClick={() =>
                                router.post(
                                  route('vaccination.visit', patient.id),
                                )
                              }
                            >
                              Start visit
                            </Button>
                          )}
                          <Button
                            size="small"
                            endIcon={<ArrowForward fontSize="small" />}
                            onClick={() => openWorkflow(patient.id)}
                          >
                            Open workflow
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
