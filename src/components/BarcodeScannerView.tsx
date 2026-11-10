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
  chakra,
} from '@chakra-ui/react';
import { Flashlight, FlashlightOff } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useBarcodeCamera } from '@/hooks/useBarcodeCamera';
import { barcodeValidationError, normalizeBarcode } from '@/lib/matching';

interface BarcodeScannerViewProps {
  onCode: (code: string) => void;
}

function ManualEntry({
  onCode,
  autoFocus,
}: BarcodeScannerViewProps & { autoFocus?: boolean }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  // Without a camera the typed code is the only way forward.
  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const problem = barcodeValidationError(value);
    if (problem) {
      setError(problem);
      inputRef.current?.focus();
      return;
    }
    setError(null);
    onCode(normalizeBarcode(value));
  };

  return (
    <Box as="form" onSubmit={handleSubmit} w="full">
      <chakra.label
        htmlFor={inputId}
        display="block"
        fontSize="sm"
        color="gray.700"
        mb={2}
      >
        Tai syötä EAN- tai ISBN-koodi käsin
      </chakra.label>
      <HStack gap={2}>
        <Input
          ref={inputRef}
          id={inputId}
          value={value}
          onChange={event => {
            setValue(event.target.value);
            setError(null);
          }}
          inputMode="numeric"
          autoComplete="off"
          placeholder="esim. 9789510474327"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          borderRadius="full"
          bg="bg.panel"
          minH="44px"
        />
        <Button
          type="submit"
          colorPalette="teal"
          borderRadius="full"
          minH="44px"
          px={5}
        >
          Hae
        </Button>
      </HStack>
      {error && (
        <Text id={errorId} role="alert" fontSize="sm" color="red.700" mt={2}>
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
            role="status"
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
            role="status"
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
                aria-label="Taskulamppu"
                size="sm"
                minW="44px"
                minH="44px"
                variant="subtle"
                borderRadius="full"
                aria-pressed={camera.torchOn}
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

      <ManualEntry onCode={onCode} autoFocus={camera.status === 'error'} />
    </VStack>
  );
}
