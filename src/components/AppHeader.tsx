'use client';

import {
  Box,
  Container,
  Flex,
  Heading,
  HStack,
  IconButton,
  Button,
  useDisclosure,
  VStack,
  Text,
  useBreakpointValue,
  Input,
  Image,
} from '@chakra-ui/react';
import {
  LogOut,
  Menu as MenuIcon,
  Download,
  Search,
  Plus,
  Shuffle,
  ScanBarcode,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  DrawerRoot,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerCloseTrigger,
} from '@/components/ui/drawer';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from '@/components/ui/menu';
import { Avatar } from '@/components/ui/avatar';

interface AppHeaderProps {
  onAddItem?: () => void;
  onSearch?: (searchTerm: string) => void;
  searchTerm?: string;
  isInstallable?: boolean;
  onInstall?: () => void;
  showSearch?: boolean;
  onRandom?: () => void;
  onScan?: () => void;
}

function SearchField({
  searchTerm,
  onSearch,
  fullWidth,
}: {
  searchTerm: string;
  onSearch?: (searchTerm: string) => void;
  fullWidth?: boolean;
}) {
  return (
    <Box
      position="relative"
      flex={fullWidth ? undefined : 1}
      w={fullWidth ? 'full' : undefined}
    >
      <Input
        placeholder="Etsi nimikettä, tekijää tai artistia"
        value={searchTerm}
        onChange={e => onSearch?.(e.target.value)}
        pl={10}
        bg="white"
        borderRadius="full"
        borderColor="blackAlpha.100"
        _focusVisible={{ borderColor: 'teal.500', shadow: 'sm' }}
      />
      <Box
        position="absolute"
        left={3}
        top="50%"
        transform="translateY(-50%)"
        color="gray.400"
        pointerEvents="none"
      >
        <Search size={16} />
      </Box>
    </Box>
  );
}

function DesktopActions({
  onAddItem,
  onRandom,
  onScan,
  isInstallable,
  onInstall,
  onSignOut,
  userName,
  userPhoto,
}: {
  onAddItem?: () => void;
  onRandom?: () => void;
  onScan?: () => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onSignOut: () => Promise<void>;
  userName?: string | null;
  userPhoto?: string | null;
}) {
  return (
    <HStack gap={2} flexShrink={0}>
      <IconButton
        variant="ghost"
        aria-label="Skannaa viivakoodi"
        title="Skannaa viivakoodi"
        onClick={onScan}
        borderRadius="full"
      >
        <ScanBarcode size={18} />
      </IconButton>
      <IconButton
        variant="ghost"
        aria-label="Arvo seuraava"
        onClick={onRandom}
        borderRadius="full"
      >
        <Shuffle size={18} />
      </IconButton>
      <Button
        onClick={onAddItem}
        colorPalette="teal"
        size="sm"
        borderRadius="full"
      >
        <Plus size={16} />
        Lisää
      </Button>
      <MenuRoot>
        <MenuTrigger asChild>
          <IconButton
            variant="ghost"
            aria-label="Käyttäjävalikko"
            borderRadius="full"
          >
            <Avatar size="sm" name={userName || ''} src={userPhoto || ''} />
          </IconButton>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value="user-info" fontSize="sm">
            {userName}
          </MenuItem>
          {isInstallable && (
            <MenuItem value="install" onClick={onInstall} fontSize="sm">
              <Download size={16} />
              Asenna sovellus
            </MenuItem>
          )}
          <MenuItem value="sign-out" onClick={onSignOut} fontSize="sm">
            <LogOut size={16} />
            Kirjaudu ulos
          </MenuItem>
        </MenuContent>
      </MenuRoot>
    </HStack>
  );
}

function MobileMenu({
  isOpen,
  onClose,
  onAddItem,
  onRandom,
  isInstallable,
  onInstall,
  onSignOut,
  userName,
  userEmail,
  userPhoto,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAddItem?: () => void;
  onRandom?: () => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onSignOut: () => Promise<void>;
  userName?: string | null;
  userEmail?: string | null;
  userPhoto?: string | null;
}) {
  return (
    <DrawerRoot
      open={isOpen}
      placement="end"
      onOpenChange={e => !e.open && onClose()}
    >
      <DrawerContent>
        <DrawerCloseTrigger />
        <DrawerHeader borderBottomWidth="1px">
          <VStack align="start" gap={2}>
            <Text fontSize="lg" fontWeight="bold">
              Valikko
            </Text>
            <HStack gap={3}>
              <Avatar
                size="sm"
                name={userName || userEmail || ''}
                src={userPhoto || ''}
              />
              <VStack align="start" gap={0}>
                <Text fontSize="sm" fontWeight="medium">
                  {userName || 'Käyttäjä'}
                </Text>
                <Text fontSize="xs" color="gray.500">
                  {userEmail}
                </Text>
              </VStack>
            </HStack>
          </VStack>
        </DrawerHeader>
        <DrawerBody pt={6}>
          <VStack align="start" gap={3} w="full">
            <Button
              onClick={() => {
                onAddItem?.();
                onClose();
              }}
              w="full"
              justifyContent="flex-start"
              colorPalette="teal"
            >
              <Plus size={16} />
              Lisää nimike
            </Button>
            <Button
              onClick={() => {
                onRandom?.();
                onClose();
              }}
              w="full"
              justifyContent="flex-start"
              variant="outline"
            >
              <Shuffle size={16} />
              Arvo seuraava
            </Button>
            {isInstallable && (
              <Button
                onClick={() => {
                  onInstall?.();
                  onClose();
                }}
                w="full"
                justifyContent="flex-start"
                variant="outline"
              >
                <Download size={16} />
                Asenna sovellus
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={onSignOut}
              w="full"
              justifyContent="flex-start"
              colorPalette="red"
              mt={4}
            >
              <LogOut size={16} />
              Kirjaudu ulos
            </Button>
          </VStack>
        </DrawerBody>
      </DrawerContent>
    </DrawerRoot>
  );
}

export default function AppHeader({
  onAddItem,
  onSearch,
  searchTerm = '',
  isInstallable,
  onInstall,
  showSearch = true,
  onRandom,
  onScan,
}: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const { open: isOpen, onOpen, onClose } = useDisclosure();
  const isMobile = useBreakpointValue({ base: true, md: false });

  const handleSignOut = async () => {
    try {
      await signOut();
      onClose();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <>
      <Box
        bg="rgba(246, 243, 238, 0.86)"
        backdropFilter="blur(18px)"
        borderBottom="1px solid"
        borderColor="blackAlpha.100"
        position="sticky"
        top={0}
        zIndex={100}
      >
        <Container maxW="7xl">
          <Flex
            align="center"
            justify="space-between"
            gap={3}
            py={{ base: 3, md: 3.5 }}
          >
            <HStack gap={3} flexShrink={0}>
              <Image
                src="/icons/icon-192x192.png"
                alt=""
                boxSize={{ base: '34px', md: '38px' }}
                borderRadius="lg"
              />
              <Heading
                size={{ base: 'md', md: 'lg' }}
                fontWeight="semibold"
                color="gray.900"
              >
                Kirjasto
              </Heading>
            </HStack>

            {!isMobile && showSearch && (
              <SearchField searchTerm={searchTerm} onSearch={onSearch} />
            )}

            {!isMobile && (
              <DesktopActions
                onAddItem={onAddItem}
                onRandom={onRandom}
                onScan={onScan}
                isInstallable={isInstallable}
                onInstall={onInstall}
                onSignOut={handleSignOut}
                userName={user?.displayName || user?.email}
                userPhoto={user?.photoURL}
              />
            )}

            {isMobile && (
              <HStack gap={1}>
                <IconButton
                  variant="ghost"
                  aria-label="Skannaa viivakoodi"
                  onClick={onScan}
                  borderRadius="full"
                >
                  <ScanBarcode size={20} />
                </IconButton>
                <IconButton
                  variant="ghost"
                  aria-label="Lisää nimike"
                  onClick={onAddItem}
                  borderRadius="full"
                >
                  <Plus size={20} />
                </IconButton>
                <IconButton
                  onClick={onOpen}
                  variant="ghost"
                  aria-label="Avaa valikko"
                  borderRadius="full"
                >
                  <MenuIcon size={20} />
                </IconButton>
              </HStack>
            )}
          </Flex>

          {isMobile && showSearch && (
            <Box pb={3}>
              <SearchField
                searchTerm={searchTerm}
                onSearch={onSearch}
                fullWidth
              />
            </Box>
          )}
        </Container>
      </Box>

      <MobileMenu
        isOpen={isOpen}
        onClose={onClose}
        onAddItem={onAddItem}
        onRandom={onRandom}
        isInstallable={isInstallable}
        onInstall={onInstall}
        onSignOut={handleSignOut}
        userName={user?.displayName}
        userEmail={user?.email}
        userPhoto={user?.photoURL}
      />
    </>
  );
}
