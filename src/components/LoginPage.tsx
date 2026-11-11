'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  Image,
  Text,
  VStack,
} from '@chakra-ui/react';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { FcGoogle } from 'react-icons/fc';
import { toaster } from '@/components/ui/toaster-instance';
import { Alert } from '@/components/ui/alert';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signInWithGoogle } = useAuth();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);

    try {
      await signInWithGoogle();
      toaster.success({
        title: 'Onnistui',
        description: 'Kirjautuminen onnistui.',
      });
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Kirjautuminen epäonnistui. Yritä uudelleen.';
      setError(errorMessage);
      toaster.error({
        title: 'Virhe',
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      as="main"
      minH="100dvh"
      bg="bg.canvas"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={4}
    >
      <Container maxW="sm">
        <VStack
          gap={6}
          bg="bg.panel"
          borderRadius="3xl"
          px={{ base: 6, md: 8 }}
          py={{ base: 10, md: 12 }}
          shadow="sm"
          borderWidth="1px"
          borderColor="blackAlpha.50"
        >
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            boxSize="72px"
            borderRadius="2xl"
          />
          <Box textAlign="center">
            <Heading as="h1" size="2xl" mb={2}>
              Kirjasto
            </Heading>
            <Text color="gray.600">
              Yhteinen kirja-, levy- ja elokuvakirjasto
            </Text>
          </Box>

          {error && <Alert status="error" title={error} borderRadius="xl" />}

          <Button
            w="full"
            size="lg"
            onClick={handleGoogleSignIn}
            loading={isLoading}
            loadingText="Kirjaudutaan sisään..."
            variant="outline"
            borderRadius="full"
            borderWidth={1}
            _hover={{ bg: 'gray.50' }}
          >
            <FcGoogle />
            Kirjaudu Google-tilillä
          </Button>

          <Text fontSize="sm" color="gray.600" textAlign="center">
            Kirjautuminen on rajattu valtuutetuille käyttäjille.
          </Text>
        </VStack>
      </Container>
    </Box>
  );
}
