'use client';

import { useId } from 'react';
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
  const titleId = useId();
  return (
    <DialogRoot
      open={open}
      onOpenChange={event => !event.open && onClose()}
      size={{ base: 'full', md: 'md' }}
      lazyMount
      unmountOnExit
    >
      <DialogContent
        aria-labelledby={titleId}
        borderRadius={{ base: 0, md: '3xl' }}
        // size "full" on mobile sets a full-height minimum; don't let it leak
        // into the desktop "md" dialog (it left a tall empty panel).
        minH={{ md: 'auto' }}
        h={{ md: 'auto' }}
      >
        <DialogHeader>
          <DialogTitle id={titleId}>Skannaa viivakoodi</DialogTitle>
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
