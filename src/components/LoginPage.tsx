'use client';

import {
  Box,
  Button,
  Container,
  Heading,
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
    <Container maxW="md" py={20}>
      <VStack gap={8} align="center">
        <Box textAlign="center">
          <Heading size="2xl" mb={4} color="teal.600">
            Kirjasto
          </Heading>
          <Text fontSize="lg" color="gray.600">
            Yhteinen kirja-, levy- ja elokuvakirjasto
          </Text>
        </Box>

        <Box w="full" maxW="sm">
          {error && (
            <Alert status="error" mb={4} title={error} borderRadius="md" />
          )}

          <Button
            w="full"
            size="lg"
            onClick={handleGoogleSignIn}
            loading={isLoading}
            loadingText="Kirjaudutaan sisään..."
            variant="outline"
            borderWidth={2}
            _hover={{
              bg: 'gray.50',
              borderColor: 'gray.300',
            }}
          >
            <FcGoogle />
            Kirjaudu Google-tilillä
          </Button>

          <Text fontSize="sm" color="gray.500" textAlign="center" mt={4}>
            Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.
          </Text>
        </Box>
      </VStack>
    </Container>
  );
}
