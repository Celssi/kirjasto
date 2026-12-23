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
  Upload,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ColorModeButton, useColorModeValue } from '@/components/ui/color-mode';
import {
  DrawerRoot,
  DrawerContent,
  DrawerHeader,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerTitle,
} from '@/components/ui/drawer';

const MOBILE_MENU_ID = 'kirjasto-mobiilivalikko';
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
  onExportJson?: () => void;
  onExportCsv?: () => void;
  onImportJson?: () => void;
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
        type="search"
        aria-label="Hae kirjastosta"
        minH="44px"
        placeholder="Etsi nimikettä, tekijää tai artistia"
        value={searchTerm}
        onChange={e => onSearch?.(e.target.value)}
        pl={10}
        bg="bg.panel"
        borderRadius="full"
        borderColor="blackAlpha.100"
        _focusVisible={{
          borderColor: 'teal.700',
          outline: '2px solid',
          outlineColor: 'teal.700',
          outlineOffset: '1px',
        }}
      />
      <Box
        position="absolute"
        left={3}
        top="50%"
        transform="translateY(-50%)"
        color="gray.600"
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
  onExportJson,
  onExportCsv,
  onImportJson,
}: {
  onAddItem?: () => void;
  onRandom?: () => void;
  onScan?: () => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onSignOut: () => Promise<void>;
  userName?: string | null;
  userPhoto?: string | null;
  onExportJson?: () => void;
  onExportCsv?: () => void;
  onImportJson?: () => void;
}) {
  return (
    <HStack gap={2} flexShrink={0}>
      <IconButton
        variant="ghost"
        aria-label="Skannaa viivakoodi"
        title="Skannaa viivakoodi"
        aria-haspopup="dialog"
        onClick={onScan}
        borderRadius="full"
        minW="44px"
        minH="44px"
      >
        <ScanBarcode size={18} />
      </IconButton>
      <IconButton
        variant="ghost"
        aria-label="Arvo seuraava"
        title="Arvo seuraava"
        onClick={onRandom}
        borderRadius="full"
        minW="44px"
        minH="44px"
      >
        <Shuffle size={18} />
      </IconButton>
      <Button
        onClick={onAddItem}
        colorPalette="teal"
        size="sm"
        minH="44px"
        px={4}
        borderRadius="full"
      >
        <Plus size={16} />
        Lisää
      </Button>
      <ColorModeButton />
      <MenuRoot>
        <MenuTrigger asChild>
          <IconButton
            variant="ghost"
            aria-label="Käyttäjävalikko"
            borderRadius="full"
            minW="44px"
            minH="44px"
          >
            <Avatar
              size="sm"
              name={userName || ''}
              src={userPhoto || undefined}
            />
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
          {onExportJson && (
            <MenuItem value="export-json" onClick={onExportJson} fontSize="sm">
              <Download size={16} />
              Vie JSON
            </MenuItem>
          )}
          {onExportCsv && (
            <MenuItem value="export-csv" onClick={onExportCsv} fontSize="sm">
              <Download size={16} />
              Vie CSV
            </MenuItem>
          )}
          {onImportJson && (
            <MenuItem value="import-json" onClick={onImportJson} fontSize="sm">
              <Upload size={16} />
              Tuo JSON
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
  onExportJson,
  onExportCsv,
  onImportJson,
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
  onExportJson?: () => void;
  onExportCsv?: () => void;
  onImportJson?: () => void;
}) {
  const mutedFg = useColorModeValue('gray.600', 'gray.300');
  return (
    <DrawerRoot
      open={isOpen}
      ids={{ content: MOBILE_MENU_ID }}
      placement="end"
      onOpenChange={e => !e.open && onClose()}
    >
      <DrawerContent>
        <DrawerCloseTrigger aria-label="Sulje valikko" />
        <DrawerHeader borderBottomWidth="1px">
          <VStack align="start" gap={2}>
            <DrawerTitle fontSize="lg" fontWeight="bold">
              Valikko
            </DrawerTitle>
            <HStack gap={3}>
              <Avatar
                size="sm"
                name={userName || userEmail || ''}
                src={userPhoto || undefined}
              />
              <VStack align="start" gap={0}>
                <Text fontSize="sm" fontWeight="medium">
                  {userName || 'Käyttäjä'}
                </Text>
                <Text fontSize="xs" color={mutedFg}>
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
              minH="44px"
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
              minH="44px"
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
                minH="44px"
                justifyContent="flex-start"
                variant="outline"
              >
                <Download size={16} />
                Asenna sovellus
              </Button>
            )}
            {onExportJson && (
              <Button
                onClick={() => {
                  onExportJson();
                  onClose();
                }}
                w="full"
                minH="44px"
                justifyContent="flex-start"
                variant="outline"
              >
                <Download size={16} />
                Vie JSON
              </Button>
            )}
            {onExportCsv && (
              <Button
                onClick={() => {
                  onExportCsv();
                  onClose();
                }}
                w="full"
                minH="44px"
                justifyContent="flex-start"
                variant="outline"
              >
                <Download size={16} />
                Vie CSV
              </Button>
            )}
            {onImportJson && (
              <Button
                onClick={() => {
                  onImportJson();
                  onClose();
                }}
                w="full"
                minH="44px"
                justifyContent="flex-start"
                variant="outline"
              >
                <Upload size={16} />
                Tuo JSON
              </Button>
            )}
            <Flex w="full" justify="space-between" align="center" pt={2}>
              <Text fontSize="sm" color={mutedFg}>
                Ulkoasu
              </Text>
              <ColorModeButton />
            </Flex>
            <Button
              variant="ghost"
              onClick={onSignOut}
              w="full"
              minH="44px"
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
  onExportJson,
  onExportCsv,
  onImportJson,
}: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const { open: isOpen, onOpen, onClose } = useDisclosure();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const headerBg = useColorModeValue(
    'rgba(250, 246, 238, 0.88)',
    'rgba(30, 35, 41, 0.92)'
  );
  const headerBorder = useColorModeValue('blackAlpha.100', 'whiteAlpha.200');
  const brandColor = useColorModeValue('gray.900', 'gray.50');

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
        as="header"
        bg={headerBg}
        backdropFilter="blur(18px)"
        borderBottom="1px solid"
        borderColor={headerBorder}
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
                as="p"
                size={{ base: 'md', md: 'lg' }}
                fontWeight="semibold"
                color={brandColor}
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
                onExportJson={onExportJson}
                onExportCsv={onExportCsv}
                onImportJson={onImportJson}
              />
            )}

            {isMobile && (
              <HStack gap={1}>
                <IconButton
                  variant="ghost"
                  aria-label="Skannaa viivakoodi"
                  aria-haspopup="dialog"
                  onClick={onScan}
                  borderRadius="full"
                  minW="44px"
                  minH="44px"
                >
                  <ScanBarcode size={20} />
                </IconButton>
                <IconButton
                  variant="ghost"
                  aria-label="Lisää nimike"
                  onClick={onAddItem}
                  borderRadius="full"
                  minW="44px"
                  minH="44px"
                >
                  <Plus size={20} />
                </IconButton>
                <IconButton
                  onClick={onOpen}
                  variant="ghost"
                  aria-label="Avaa valikko"
                  aria-haspopup="dialog"
                  aria-expanded={isOpen}
                  aria-controls={MOBILE_MENU_ID}
                  borderRadius="full"
                  minW="44px"
                  minH="44px"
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
        onExportJson={onExportJson}
        onExportCsv={onExportCsv}
        onImportJson={onImportJson}
      />
    </>
  );
}
