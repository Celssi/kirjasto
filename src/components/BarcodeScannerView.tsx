'use client';

import {
  Box,
  Button,
  HStack,
  IconButton,
  Input,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react';
import { Flashlight, FlashlightOff } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { useBarcodeCamera } from '@/hooks/useBarcodeCamera';
import { isValidBarcode, normalizeBarcode } from '@/lib/matching';

interface BarcodeScannerViewProps {
  onCode: (code: string) => void;
}

function ManualEntry({ onCode }: BarcodeScannerViewProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const code = normalizeBarcode(value);
    if (!isValidBarcode(code)) {
      setError('Tarkista koodi: numerot tai tarkistenumero eivät täsmää.');
      return;
    }
    setError(null);
    onCode(code);
  };

  return (
    <Box as="form" onSubmit={handleSubmit} w="full">
      <Text fontSize="sm" color="gray.600" mb={2}>
        Tai syötä EAN- tai ISBN-koodi käsin
      </Text>
      <HStack gap={2}>
        <Input
          value={value}
          onChange={event => {
            setValue(event.target.value);
            setError(null);
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="esim. 9789510474327"
          aria-label="Viivakoodi"
          aria-invalid={Boolean(error)}
          borderRadius="full"
          bg="white"
        />
        <Button
          type="submit"
          colorPalette="teal"
          borderRadius="full"
          disabled={!value.trim()}
        >
          Hae
        </Button>
      </HStack>
      {error && (
        <Text fontSize="sm" color="red.600" mt={2}>
          {error}
        </Text>
      )}
    </Box>
  );
}

export function BarcodeScannerView({ onCode }: BarcodeScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useBarcodeCamera(videoRef, onCode);

  return (
    <VStack gap={5} w="full">
      <Box
        position="relative"
        w="full"
        aspectRatio="4 / 3"
        bg="gray.900"
        borderRadius="2xl"
        overflow="hidden"
      >
        <video
          ref={videoRef}
          className="scanner-video"
          muted
          playsInline
          autoPlay
          aria-label="Kameran esikatselu"
        />

        {camera.status === 'scanning' && (
          <Box className="scanner-frame" aria-hidden="true">
            <Box className="scanner-line" />
          </Box>
        )}

        {camera.status === 'starting' && (
          <VStack
            position="absolute"
            inset="0"
            justify="center"
            color="white"
            gap={3}
          >
            <Spinner size="lg" />
            <Text fontSize="sm">Käynnistetään kameraa…</Text>
          </VStack>
        )}

        {camera.status === 'error' && (
          <VStack
            position="absolute"
            inset="0"
            justify="center"
            color="white"
            px={8}
            textAlign="center"
          >
            <Text fontSize="sm">{camera.error}</Text>
          </VStack>
        )}

        {camera.status === 'scanning' && (
          <HStack
            position="absolute"
            left={0}
            right={0}
            bottom={0}
            justify="space-between"
            px={4}
            py={3}
            bg="linear-gradient(to top, rgba(0,0,0,0.6), transparent)"
            color="white"
          >
            <Text fontSize="sm">Kohdista viivakoodi kehykseen</Text>
            {camera.torchSupported && (
              <IconButton
                aria-label={
                  camera.torchOn ? 'Sammuta taskulamppu' : 'Sytytä taskulamppu'
                }
                size="sm"
                variant="subtle"
                borderRadius="full"
                onClick={() => void camera.toggleTorch()}
              >
                {camera.torchOn ? (
                  <FlashlightOff size={16} />
                ) : (
                  <Flashlight size={16} />
                )}
              </IconButton>
            )}
          </HStack>
        )}
      </Box>

      <ManualEntry onCode={onCode} />
    </VStack>
  );
}
