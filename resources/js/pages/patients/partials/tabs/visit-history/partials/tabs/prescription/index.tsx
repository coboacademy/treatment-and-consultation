import { router, usePage } from '@inertiajs/react';
import { Edit, Add, Print, Save, Close } from '@mui/icons-material';
import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import {
  Box,
  Button,
  Dialog,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import {
  type IPrescription,
  type IPrescriptionFormData,
  type IPatient,
  type IVisitWithMetaData,
} from '@/interfaces';
import { calculateAge } from '@/utils/helpers';
import { formatDob, formatPhoneNumber } from '@/utils/format';
import { useToast } from '@/components/ui/toast';

import PatientField from './partials/patient-field';
import MedicineItemForm from './partials/prescription-item-form';
import PrescriptionPrint from './partials/print';

type Props = {
  patient: IPatient;
  selectedVisit: IVisitWithMetaData | null;
  prescription: IPrescription | null;
};
const PrescriptionTab = ({ patient, selectedVisit, prescription }: Props) => {
  const { openModal, closeModal } = useModal();
  const { can } = usePermissions();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const isVisitClosed = selectedVisit?.status === 'closed';
  const canEdit =
    !isVisitClosed &&
    can(prescription ? 'update_prescription' : 'create_prescription');
  const [isEditing, setIsEditing] = useState(!prescription && canEdit);
  const [openPrint, setOpenPrint] = useState(false);
  const {
    medicines,
    medicationRoutes,
    medicineInstructions,
    consultationDiagnoses,
  } = usePage<{
    medicines: {
      id: number;
      name: string;
      unit_id?: number | null;
      unit?: {
        id: number;
        name: string;
      } | null;
      strength?: string | null;
    }[];
    medicationRoutes: {
      id: number;
      name: string;
    }[];
    medicineInstructions: {
      id: number;
      name: string;
    }[];
    consultationDiagnoses: string[];
  }>().props;
  const instructionOptions = useMemo(
    () =>
      medicineInstructions.map((instruction) => ({
        label: instruction.name,
        value: instruction.id,
      })),
    [medicineInstructions],
  );
  const prescriptionItems = useMemo<IPrescriptionFormData['items']>(
    () =>
      prescription?.items.map((item) => {
        const medicine = medicines.find(
          (medicine) => medicine.id === item.medicine?.id,
        );

        return {
          medicine: medicine ?? item.medicine ?? { id: 0, name: '' },
          quantity: item.quantity ?? 0,
          unit: item.unit ?? { id: 0, name: medicine?.unit?.name ?? '' },
          route_id: item.route?.id ?? null,
          morning: item.morning ?? null,
          afternoon: item.afternoon ?? null,
          evening: item.evening ?? null,
          night: item.night ?? null,
          numberOfDay: item.number_of_day ?? null,
          notes: item.notes,
          instruction:
            instructionOptions.find(
              (opt) => opt.value === item.medicine_instruction_id,
            ) ?? null,
        };
      }) ?? [],
    [medicines, prescription, instructionOptions],
  );
  const { control, reset } = useForm<IPrescriptionFormData>({
    defaultValues: { items: prescriptionItems },
  });
  const { fields, append, update } = useFieldArray({
    control,
    name: 'items',
  });
  useEffect(() => {
    reset({ items: prescriptionItems });
  }, [prescriptionItems, reset]);
  useEffect(() => {
    setIsEditing(!prescription && canEdit);
  }, [prescription, selectedVisit?.id, canEdit]);
  const availableMedicineOptions = useMemo(() => {
    const existingMedicineIds = new Set(
      fields.map((field) => field.medicine?.id),
    );

    return medicines.filter(
      (medicine) => !existingMedicineIds.has(medicine.id),
    );
  }, [medicines, fields]);
  const openAddModal = () => {
    if (!isEditing) {
      return;
    }

    openModal({
      title: 'Add Medicine',
      content: (
        <MedicineItemForm
          medicines={availableMedicineOptions}
          routes={medicationRoutes}
          instructions={instructionOptions}
          onSave={(data) => {
            append(data);
            closeModal();
          }}
          onClose={closeModal}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };
  const openEditModal = (index: number) => {
    if (!isEditing) {
      return;
    }

    const item = fields[index];
    openModal({
      title: 'Edit Medicine',
      content: (
        <MedicineItemForm
          medicines={medicines}
          routes={medicationRoutes}
          instructions={instructionOptions}
          defaultValues={item}
          onSave={(data) => {
            update(index, data);
            closeModal();
          }}
          onClose={closeModal}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };
  const cancelEditing = () => {
    reset({ items: prescriptionItems });
    setIsEditing(false);
  };
  const savePrescription = () => {
    if (!selectedVisit || !canEdit || fields.length === 0) {
      return;
    }

    const hasInvalidItem = fields.some(
      (item) => !item.medicine?.id || !item.unit?.name,
    );

    if (hasInvalidItem) {
      toast('Each medicine must have a medicine and unit selected.', {
        variant: 'error',
      });

      return;
    }

    const payload = {
      visit_id: selectedVisit.id,
      notes: prescription?.notes ?? null,
      items: fields.map((item) => ({
        medicine_id: item.medicine.id,
        route_id: item.route_id,
        unit_id: item.unit?.id ?? null,
        morning: item.morning ?? null,
        afternoon: item.afternoon ?? null,
        evening: item.evening ?? null,
        night: item.night ?? null,
        number_of_day:
          item.numberOfDay && item.numberOfDay > 0 ? item.numberOfDay : null,
        quantity: item.quantity ?? null,
        notes: item.notes ?? null,
        medicine_instruction_id: item.instruction?.value ?? null,
      })),
    };
    setIsSaving(true);
    const options = {
      onSuccess: () => {
        setIsEditing(false);
      },
      onError: () => {
        toast('Unable to save prescription.', { variant: 'error' });
      },
      onFinish: () => setIsSaving(false),
    };

    if (prescription) {
      router.put(
        route('patients.prescriptions.update', [patient.id, prescription.id]),
        payload,
        options,
      );
    } else {
      router.post(
        route('patients.prescriptions.store', patient.id),
        payload,
        options,
      );
    }
  };

  if (!selectedVisit) {
    return (
      <Box>
        <Typography component="h3">Prescriptions</Typography>
        <Typography component="p" sx={{ mt: 0.5 }}>
          Select a visit to manage prescriptions.
        </Typography>
      </Box>
    );
  }

  if (!prescription && fields.length === 0) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          alignItems: 'center',
          justifyContent: 'center',
          py: 8,
          textAlign: 'center',
        }}
      >
        <Typography>No Prescription</Typography>
        {canEdit && (
          <Button
            variant="contained"
            onClick={openAddModal}
            startIcon={<Add sx={{ fontSize: 16 }} />}
          >
            Start Prescription
          </Button>
        )}
      </Box>
    );
  }

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          border: 1,
          borderColor: 'divider',
          borderRadius: 0,
          position: 'relative',
          p: 4,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box>
          <Typography
            sx={{
              fontFamily: 'Moul',
              color: 'info.main',
              textAlign: 'center',
              letterSpacing: 1,
              fontSize: '1.3rem',
            }}
          >
            ព្រះរាជាណាចក្រកម្ពុជា
          </Typography>
          <Typography
            sx={{
              fontFamily: 'Moul',
              color: 'info.main',
              textAlign: 'center',
              letterSpacing: 1,
              mt: 0.5,
            }}
          >
            ជាតិ សាសនា ព្រះមហាក្សត្រ
          </Typography>

          <Box
            sx={{
              position: 'absolute',
              top: 32,
              left: 32,
              display: 'flex',
              width: 80,
              height: 80,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              borderRadius: '50%',
              overflow: 'hidden',
            }}
          >
            <Box
              component="img"
              src="/storage/logo-standalone-no-bg.png"
              alt="logo"
              sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </Box>

          <Box sx={{ position: 'absolute', top: '1rem', right: '1rem' }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'end',
              }}
            >
              {!isEditing ? (
                <Box className="no-print" sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="outlined"
                    startIcon={<Print sx={{ fontSize: 16 }} />}
                    onClick={() => setOpenPrint(true)}
                  >
                    Print
                  </Button>
                  {canEdit && (
                    <Button
                      variant="contained"
                      startIcon={<Edit sx={{ fontSize: 16 }} />}
                      onClick={() => setIsEditing(true)}
                    >
                      Edit
                    </Button>
                  )}
                </Box>
              ) : (
                <Box className="no-print" sx={{ display: 'flex', gap: 1 }}>
                  {prescription && (
                    <Button
                      variant="outlined"
                      color="secondary"
                      startIcon={<Close sx={{ fontSize: 16 }} />}
                      onClick={cancelEditing}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    variant="contained"
                    startIcon={<Save sx={{ fontSize: 16 }} />}
                    onClick={savePrescription}
                    disabled={isSaving}
                  >
                    Save
                  </Button>
                  <Button
                    onClick={openAddModal}
                    variant="contained"
                    color="info"
                    startIcon={<Add sx={{ fontSize: 16 }} />}
                    disabled={isSaving}
                  >
                    Add Medicine
                  </Button>
                </Box>
              )}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            {[
              {
                label: 'Khmer Name',
                value: `${patient.khmer_first_name} ${patient.khmer_last_name}`,
              },
              {
                label: 'Gender',
                value: patient.gender,
              },
              {
                label: 'Age',
                value: `${calculateAge(patient.date_of_birth)} years old`,
              },
              {
                label: 'Name',
                value: `${patient.last_name} ${patient.first_name}`,
              },
              {
                label: 'Phone',
                value: formatPhoneNumber(patient.phone_number),
              },
              {
                label: 'Blood Group',
                value: patient.blood_group,
              },
              {
                label: 'National ID',
                value: patient.national_id,
              },
              {
                label: 'Date',
                value: formatDob(
                  prescription?.created_at ?? new Date().toISOString(),
                ),
              },
              {
                label: 'Diagnosis',
                value: consultationDiagnoses.join(', '),
              },
            ].map((info) => (
              <PatientField
                key={info.label}
                label={info.label}
                value={info.value!}
                fontSize="14px"
              />
            ))}
          </Box>
        </Box>

        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <TableContainer sx={{ flex: 1 }}>
            <Table
              sx={{
                borderCollapse: 'collapse',
                '& .MuiTableCell-root': {
                  border: 1,
                  borderColor: 'divider',
                },
              }}
            >
              <TableHead
                sx={{
                  '& .MuiTableCell-root': {
                    border: 1,
                    borderColor: 'divider',
                  },
                }}
              >
                <TableRow
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                  }}
                >
                  <TableCell width="5%" align="center">
                    No.
                  </TableCell>
                  <TableCell width="30%">Medicine Name</TableCell>
                  <TableCell width="10%">Quantity</TableCell>
                  <TableCell width="40%">Usage</TableCell>
                  <TableCell width="10%">Days</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {fields.map((field, index) => (
                  <TableRow
                    key={field.id}
                    sx={
                      isEditing
                        ? {
                          cursor: 'pointer',
                          '&:hover': {
                            bgcolor: 'action.hover',
                          },
                        }
                        : undefined
                    }
                    onClick={isEditing ? () => openEditModal(index) : undefined}
                  >
                    <TableCell align="center">{index + 1}</TableCell>
                    <TableCell>{field.medicine?.name}</TableCell>
                    <TableCell>
                      {field.quantity} {field.unit?.name}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                        {field.instruction?.label && (
                          <Box component="span">{field.instruction.label}</Box>
                        )}
                        {field.morning && (
                          <Box component="span">
                            {`Morning ${field.morning} ${field.unit.name}`}
                          </Box>
                        )}
                        {field.afternoon && (
                          <Box component="span">
                            {`Afternoon ${field.afternoon} ${field.unit.name}`}
                          </Box>
                        )}
                        {field.evening && (
                          <Box component="span">
                            {`Evening ${field.evening} ${field.unit.name}`}
                          </Box>
                        )}
                        {field.night && (
                          <Box component="span">
                            {`Night ${field.night} ${field.unit.name}`}
                          </Box>
                        )}
                        {field.notes && (
                          <Box component="span">{field.notes}</Box>
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>{field.numberOfDay}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ height: '100px' }}>
            <Typography sx={{ fontSize: 14, textAlign: 'end' }}>
              Treating Physician
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Dialog
        open={openPrint}
        maxWidth="md"
        onClose={() => setOpenPrint(false)}
        slotProps={{
          transition: {
            onEntered: () => {
              window.print();
            },
          },
        }}
        scroll="body"
      >
        <PrescriptionPrint
          onClose={() => setOpenPrint(false)}
          patient={patient}
          prescription={prescription!}
          diagnoses={consultationDiagnoses}
          instructionOptions={instructionOptions}
        />
      </Dialog>
    </>
  );
};

export default PrescriptionTab;
