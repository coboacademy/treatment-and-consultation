import {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import { Close as X } from '@mui/icons-material';
import Alert, { type AlertProps } from '@/components/ui/modal/alert';

interface ModalConfig {
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
  preventClickAway?: boolean;
  preventEscape?: boolean;
  scroll?: 'body' | 'paper';
}

interface DialogConfig {
  id: string;
  type: 'modal' | 'alert';
  title: ReactNode;
  content: ReactNode;
  open: boolean;
  config?: ModalConfig;
  alertProps?: Omit<AlertProps, 'onClose'>;
}

interface ModalContextType {
  openModal: (dialog: Omit<DialogConfig, 'id' | 'open' | 'type'>) => string;
  openAlert: (alert: Omit<AlertProps, 'onClose'>) => string;
  closeModal: () => void;
}

const ModalContext = createContext<ModalContextType | null>(null);

export const useModal = () => {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('useModal must be used within ModalProvider');
  return ctx;
};

const extendedMaxWidths: Record<string, string> = {
  '2xl': '42rem',
  '3xl': '48rem',
  '4xl': '56rem',
  '5xl': '64rem',
};

export const ModalProvider = ({ children }: { children: ReactNode }) => {
  const dialogIdRef = useRef(0);
  const [dialogs, setDialogs] = useState<DialogConfig[]>([]);

  const openModal = useCallback(
    (dialog: Omit<DialogConfig, 'id' | 'open' | 'type'>) => {
      dialogIdRef.current += 1;
      const id = `modal-${dialogIdRef.current}`;
      setDialogs((prev) => [
        ...prev,
        { ...dialog, id, type: 'modal', open: true },
      ]);
      return id;
    },
    [],
  );

  const openAlert = useCallback((alertProps: Omit<AlertProps, 'onClose'>) => {
    dialogIdRef.current += 1;
    const id = `alert-${dialogIdRef.current}`;
    setDialogs((prev) => [
      ...prev,
      {
        id,
        type: 'alert',
        title: '',
        content: null,
        alertProps,
        open: true,
        config: { maxWidth: 'xs', preventClickAway: true },
      } as DialogConfig,
    ]);
    return id;
  }, []);

  const closeModal = useCallback(() => {
    setDialogs((prev) => {
      if (prev.length === 0) return prev;
      const lastIndex = prev.length - 1;
      return prev.map((d, i) => (i === lastIndex ? { ...d, open: false } : d));
    });
  }, []);

  const handleExited = useCallback((dialogId: string) => {
    setDialogs((prev) => prev.filter((d) => d.id !== dialogId));
  }, []);

  return (
    <ModalContext.Provider value={{ openModal, openAlert, closeModal }}>
      {children}
      {dialogs.map((dialog) => {
        const isAlert = dialog.type === 'alert';

        const titleId = `${dialog.id}-title`;
        const descriptionId = `${dialog.id}-description`;
        const detailsId = `${dialog.id}-details`;
        const describedBy = [
          dialog.alertProps?.description && descriptionId,
          dialog.alertProps?.details?.length && detailsId,
        ]
          .filter(Boolean)
          .join(' ');

        const content =
          isAlert && dialog.alertProps ? (
            <Alert
              {...dialog.alertProps}
              onClose={closeModal}
              titleId={titleId}
              descriptionId={descriptionId}
              detailsId={detailsId}
            />
          ) : (
            dialog.content
          );

        const handleClose = (
          _event: object,
          reason: 'backdropClick' | 'escapeKeyDown',
        ) => {
          if (reason === 'backdropClick' && dialog.config?.preventClickAway)
            return;
          if (reason === 'escapeKeyDown' && dialog.config?.preventEscape)
            return;
          closeModal();
        };

        const defaultSizes = ['xs', 'sm', 'md', 'lg', 'xl'];
        const muiMaxWidth = (
          dialog.config?.maxWidth &&
          defaultSizes.includes(dialog.config.maxWidth)
            ? dialog.config.maxWidth
            : 'md'
        ) as 'xs' | 'sm' | 'md' | 'lg' | 'xl';

        const customWidth = dialog.config?.maxWidth
          ? extendedMaxWidths[dialog.config.maxWidth]
          : undefined;

        return (
          <Dialog
            key={dialog.id}
            open={dialog.open}
            onClose={handleClose}
            maxWidth={muiMaxWidth}
            fullWidth
            scroll={dialog.config?.scroll}
            role={isAlert ? 'alertdialog' : 'dialog'}
            aria-labelledby={titleId}
            aria-describedby={describedBy || undefined}
            slotProps={{
              transition: {
                onExited: () => handleExited(dialog.id),
              },
            }}
            sx={
              customWidth
                ? {
                  '& .MuiDialog-paper': { maxWidth: customWidth },
                }
                : undefined
            }
          >
            {isAlert ? (
              content
            ) : (
              <>
                <DialogTitle
                  id={titleId}
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}
                >
                  {dialog.title}
                  <IconButton
                    aria-label="close"
                    onClick={() => closeModal()}
                  >
                    <X sx={{ fontSize: 18 }} />
                  </IconButton>
                </DialogTitle>
                {content}
              </>
            )}
          </Dialog>
        );
      })}
    </ModalContext.Provider>
  );
};
