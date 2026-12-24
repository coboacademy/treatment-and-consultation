import { LocalPharmacy } from '@mui/icons-material';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';

import { useModal } from '@/components/ui/modal';
import { usePermissions } from '@/hooks/use-permissions';
import type {
  IPatientVaccinePackage,
  IVaccinationPackageCoverage,
  IVaccinePackage,
} from '@/interfaces';

import PackagePurchaseForm from './package-purchase-form';

type Props = {
  patientId: number;
  visitId: number | null;
  coverage: IVaccinationPackageCoverage | null;
  packages: IVaccinePackage[];
  patientPackages: IPatientVaccinePackage[];
};

const PackageSection = ({
  patientId,
  visitId,
  coverage,
  packages,
  patientPackages,
}: Props) => {
  const { openModal } = useModal();
  const { can } = usePermissions();

  const openPackagePurchase = () => {
    openModal({
      title: 'Purchase package',
      content: (
        <PackagePurchaseForm
          patientId={patientId}
          visitId={visitId}
          packages={packages}
        />
      ),
      config: { preventClickAway: true, maxWidth: '2xl' },
    });
  };

  return (
    <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Package coverage
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {coverage
              ? `${coverage.package_name} — ${coverage.remaining_doses} dose(s) remaining`
              : 'No active package covers this vaccine.'}
          </Typography>
        </Box>
        {can('create_vaccination') && (
          <Button
            variant="outlined"
            startIcon={<LocalPharmacy />}
            onClick={openPackagePurchase}
            disabled={packages.length === 0}
          >
            Purchase package
          </Button>
        )}
      </Stack>
      {patientPackages.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap' }}>
          {patientPackages.map((patientPackage) => (
            <Chip
              key={patientPackage.id}
              size="small"
              color={patientPackage.status === 'active' ? 'success' : 'default'}
              label={`${patientPackage.package?.name ?? ''} (${patientPackage.status})`}
            />
          ))}
        </Stack>
      )}
    </Paper>
  );
};

export default PackageSection;
