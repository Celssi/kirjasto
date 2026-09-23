'use client';

import { BarcodeScannerView } from '@/components/BarcodeScannerView';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogCloseTrigger,
} from '@/components/ui/dialog';

interface BarcodeScanDialogProps {
  open: boolean;
  onClose: () => void;
  onCode: (code: string) => void;
}

export function BarcodeScanDialog({
  open,
  onClose,
  onCode,
}: BarcodeScanDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={event => !event.open && onClose()}
      size={{ base: 'full', md: 'md' }}
      lazyMount
      unmountOnExit
    >
      <DialogContent borderRadius={{ base: 0, md: '3xl' }}>
        <DialogHeader>
          <DialogTitle>Skannaa viivakoodi</DialogTitle>
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody pb={6}>
          <BarcodeScannerView
            onCode={code => {
              onClose();
              onCode(code);
            }}
          />
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}
