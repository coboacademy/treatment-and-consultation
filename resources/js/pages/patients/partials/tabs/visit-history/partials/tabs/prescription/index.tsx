import { router, usePage } from '@inertiajs/react';
import { Add } from '@mui/icons-material';
import { Box, Button, Paper, Typography } from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

import { useModal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IMedicationRoute,
  IMedicineInstruction,
  IMedicineOption,
  IPatient,
  IPrescription,
  IPrescriptionFormData,
  IVisitWithMetaData,
} from '@/interfaces';

import PrescriptionHeader from './partials/prescription-header';
import PrescriptionItemForm from './partials/prescription-item-form';
import PrescriptionItemsTable from './partials/prescription-items-table';
import PrescriptionPrintDialog from './partials/prescription-print-dialog';
import PrescriptionToolbar from './partials/prescription-toolbar';
import {
  getDefaultPrescriptionItems,
  toPrescriptionItemPayload,
} from './partials/prescription-values';

type Props = {
  patient: IPatient;
  selectedVisit: IVisitWithMetaData | null;
  prescription: IPrescription | null;
};

const PrescriptionTab = ({ patient, selectedVisit, prescription }: Props) => {
  const { openModal, closeModal } = useModal();
  const { can } = usePermissions();
  const { toast } = useToast();
  const {
    medicines,
    medicationRoutes,
    medicineInstructions,
    units,
    consultationDiagnoses,
  } = usePage<{
    medicines: IMedicineOption[];
    medicationRoutes: Pick<IMedicationRoute, 'id' | 'name'>[];
    medicineInstructions: Pick<IMedicineInstruction, 'id' | 'name'>[];
    units: Array<{
      id: number;
      name: string;
      dosage_forms: Array<{ id: number; name: string }>;
    }>;
    consultationDiagnoses: string[];
  }>().props;

  const isVisitClosed = selectedVisit?.status === 'closed';
  const canEdit =
    !isVisitClosed &&
    can(prescription ? 'update_prescription' : 'create_prescription');

  const [isProcessing, setIsProcessing] = useState(false);
  const [isEditing, setIsEditing] = useState(!prescription && canEdit);
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const instructionOptions = useMemo(
    () =>
      medicineInstructions.map(({ id, name }) => ({ label: name, value: id })),
    [medicineInstructions],
  );
  const prescriptionItems = useMemo(
    () =>
      getDefaultPrescriptionItems(prescription, medicines, instructionOptions),
    [medicines, prescription, instructionOptions],
  );
  const { control, reset } = useForm<Pick<IPrescriptionFormData, 'items'>>({
    defaultValues: { items: prescriptionItems },
  });
  const { fields, append, update } = useFieldArray({ control, name: 'items' });

  useEffect(() => {
    reset({ items: prescriptionItems });
  }, [prescriptionItems, reset]);

  useEffect(() => {
    setIsEditing(!prescription && canEdit);
  }, [prescription, selectedVisit?.id, canEdit]);

  const openAddMedicineForm = () => {
    if (!isEditing) {
      return;
    }

    const usedMedicineIds = new Set(fields.map(({ medicine }) => medicine?.id));

    openModal({
      title: 'Add Medicine',
      content: (
        <PrescriptionItemForm
          medicines={medicines.filter(({ id }) => !usedMedicineIds.has(id))}
          routes={medicationRoutes}
          instructions={instructionOptions}
          units={units ?? []}
          onSave={(item) => {
            append(item);
            closeModal();
          }}
        />
      ),
      config: { preventClickAway: true, maxWidth: '5xl' },
    });
  };

  const openEditMedicineForm = (index: number) => {
    if (!isEditing) {
      return;
    }

    openModal({
      title: 'Edit Medicine',
      content: (
        <PrescriptionItemForm
          medicines={medicines}
          routes={medicationRoutes}
          instructions={instructionOptions}
          units={units ?? []}
          item={fields[index]}
          onSave={(item) => {
            update(index, item);
            closeModal();
          }}
        />
      ),
      config: { preventClickAway: true, maxWidth: '5xl' },
    });
  };

  const handleCancel = () => {
    reset({ items: prescriptionItems });
    setIsEditing(false);
  };

  const handleSave = () => {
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
      items: fields.map(toPrescriptionItemPayload),
    };
    const visitOptions = {
      onStart: () => setIsProcessing(true),
      onSuccess: () => setIsEditing(false),
      onError: (errors: Record<string, string>) =>
        toast(
          Object.values(errors).join(' ') || 'Unable to save prescription.',
          { variant: 'error' },
        ),
      onFinish: () => setIsProcessing(false),
    };

    if (prescription) {
      router.put(
        route('patients.prescriptions.update', [patient.id, prescription.id]),
        payload,
        visitOptions,
      );

      return;
    }

    router.post(
      route('patients.prescriptions.store', patient.id),
      payload,
      visitOptions,
    );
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
            onClick={openAddMedicineForm}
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
        <PrescriptionHeader
          patient={patient}
          prescribedAt={prescription?.created_at}
          diagnoses={consultationDiagnoses}
          toolbar={
            <PrescriptionToolbar
              isEditing={isEditing}
              isProcessing={isProcessing}
              canEdit={canEdit}
              canCancel={prescription !== null}
              onPrint={() => setIsPrintOpen(true)}
              onEdit={() => setIsEditing(true)}
              onCancel={handleCancel}
              onSave={handleSave}
              onAddMedicine={openAddMedicineForm}
            />
          }
        />
        <PrescriptionItemsTable
          items={fields}
          isEditing={isEditing}
          onEditItem={openEditMedicineForm}
        />
        <Box sx={{ height: '100px' }}>
          <Typography sx={{ fontSize: 14, textAlign: 'end' }}>
            Treating Physician
          </Typography>
        </Box>
      </Paper>

      {prescription && (
        <PrescriptionPrintDialog
          open={isPrintOpen}
          onClose={() => setIsPrintOpen(false)}
          patient={patient}
          prescription={prescription}
          diagnoses={consultationDiagnoses}
          instructionOptions={instructionOptions}
        />
      )}
    </>
  );
};

export default PrescriptionTab;
