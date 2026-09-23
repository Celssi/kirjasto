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
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useColorModeValue } from '@/components/ui/color-mode';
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
import { CategoryFilterSelect } from '@/components/CategoryFilterSelect';
import { ITEM_CATEGORIES } from '@/types';

interface AppHeaderProps {
  onAddItem?: () => void;
  onSearch?: (searchTerm: string) => void;
  searchTerm?: string;
  onCategoryFilter?: (category: string) => void;
  selectedCategory?: string;
  onMissingFilter?: (missingOnly: boolean) => void;
  missingOnly?: boolean;
  isInstallable?: boolean;
  onInstall?: () => void;
  showSearch?: boolean;
  onRandom?: () => void;
}

interface HeaderSearchFieldsProps {
  searchTerm: string;
  selectedCategory: string;
  missingOnly: boolean;
  onSearch?: (searchTerm: string) => void;
  onCategoryFilter?: (category: string) => void;
  onMissingFilter?: (missingOnly: boolean) => void;
  layout: 'desktop' | 'mobile';
}

function HeaderSearchFields({
  searchTerm,
  selectedCategory,
  missingOnly,
  onSearch,
  onCategoryFilter,
  onMissingFilter,
  layout,
}: HeaderSearchFieldsProps) {
  const isDesktop = layout === 'desktop';

  const searchInput = (
    <Box
      position="relative"
      flex={isDesktop ? 1 : undefined}
      w={isDesktop ? undefined : 'full'}
    >
      <Input
        placeholder="Etsi nimikkeitä..."
        value={searchTerm}
        onChange={e => onSearch?.(e.target.value)}
        pl={10}
      />
      <Box
        position="absolute"
        left={3}
        top="50%"
        transform="translateY(-50%)"
        color="gray.400"
      >
        <Search size={16} />
      </Box>
    </Box>
  );

  const categorySelect = (
    <CategoryFilterSelect
      w={isDesktop ? undefined : 'full'}
      minW={isDesktop ? undefined : 'unset'}
      value={selectedCategory}
      onChange={v => onCategoryFilter?.(v)}
      categories={[...ITEM_CATEGORIES]}
    />
  );

  const missingToggle = (
    <Button
      size="sm"
      variant={missingOnly ? 'solid' : 'outline'}
      colorPalette="orange"
      onClick={() => onMissingFilter?.(!missingOnly)}
      w={isDesktop ? undefined : 'full'}
    >
      Puuttuvat
    </Button>
  );

  if (isDesktop) {
    return (
      <HStack gap={4} flex={1} maxW="2xl" mx={8}>
        {searchInput}
        {categorySelect}
        {missingToggle}
      </HStack>
    );
  }

  return (
    <VStack gap={3} pb={3} w="full">
      {searchInput}
      {categorySelect}
      {missingToggle}
    </VStack>
  );
}

function HeaderDesktopActions({
  onAddItem,
  onRandom,
  isInstallable,
  onInstall,
  onSignOut,
  userName,
  userPhoto,
}: {
  onAddItem?: () => void;
  onRandom?: () => void;
  isInstallable?: boolean;
  onInstall?: () => void;
  onSignOut: () => Promise<void>;
  userName?: string | null;
  userPhoto?: string | null;
}) {
  return (
    <HStack gap={3}>
      <Button onClick={onRandom} size="sm" variant="outline">
        <Shuffle size={16} />
        Arvo seuraava
      </Button>
      <Button onClick={onAddItem} colorPalette="teal" size="sm">
        <Plus size={16} />
        Lisää nimike
      </Button>
      {isInstallable && (
        <Button
          onClick={onInstall}
          size="sm"
          colorPalette="gray"
          variant="outline"
        >
          <Download size={16} />
          Asenna
        </Button>
      )}
      <MenuRoot>
        <MenuTrigger asChild>
          <IconButton variant="ghost" aria-label="Käyttäjävalikko">
            <Avatar size="sm" name={userName || ''} src={userPhoto || ''} />
          </IconButton>
        </MenuTrigger>
        <MenuContent>
          <MenuItem value="user-info" fontSize="sm">
            {userName}
          </MenuItem>
          <MenuItem value="sign-out" onClick={onSignOut} fontSize="sm">
            <LogOut size={16} />
            Kirjaudu ulos
          </MenuItem>
        </MenuContent>
      </MenuRoot>
    </HStack>
  );
}

export default function AppHeader({
  onAddItem,
  onSearch,
  searchTerm = '',
  onCategoryFilter,
  selectedCategory = '',
  onMissingFilter,
  missingOnly = false,
  isInstallable,
  onInstall,
  showSearch = true,
  onRandom,
}: AppHeaderProps) {
  const { user, signOut } = useAuth();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  const { open: isOpen, onOpen, onClose } = useDisclosure();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const iconSize = useBreakpointValue({ base: 24, md: 20 });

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
        bg={bgColor}
        borderBottom="1px"
        borderColor={borderColor}
        position="sticky"
        top={0}
        zIndex={100}
      >
        <Container maxW="6xl">
          <Flex align="center" justify="space-between" py={{ base: 3, md: 4 }}>
            <HStack gap={3}>
              <Image
                src="/icons/icon-192x192.png"
                alt="Kirjasto-logo"
                boxSize={{ base: '32px', md: '40px' }}
                borderRadius="full"
              />
              <Heading size={{ base: 'md', md: 'lg' }} color="teal.600">
                Kirjasto
              </Heading>
            </HStack>

            {!isMobile && showSearch && (
              <HeaderSearchFields
                layout="desktop"
                searchTerm={searchTerm}
                selectedCategory={selectedCategory}
                missingOnly={missingOnly}
                onSearch={onSearch}
                onCategoryFilter={onCategoryFilter}
                onMissingFilter={onMissingFilter}
              />
            )}

            {!isMobile && (
              <HeaderDesktopActions
                onAddItem={onAddItem}
                onRandom={onRandom}
                isInstallable={isInstallable}
                onInstall={onInstall}
                onSignOut={handleSignOut}
                userName={user?.displayName || user?.email}
                userPhoto={user?.photoURL}
              />
            )}

            {isMobile && (
              <IconButton
                onClick={onOpen}
                variant="ghost"
                aria-label="Avaa valikko"
                size={{ base: 'md', md: 'sm' }}
                minH={{ base: '40px', md: 'auto' }}
                minW={{ base: '40px', md: 'auto' }}
              >
                <MenuIcon size={iconSize} />
              </IconButton>
            )}
          </Flex>

          {isMobile && showSearch && (
            <HeaderSearchFields
              layout="mobile"
              searchTerm={searchTerm}
              selectedCategory={selectedCategory}
              missingOnly={missingOnly}
              onSearch={onSearch}
              onCategoryFilter={onCategoryFilter}
              onMissingFilter={onMissingFilter}
            />
          )}
        </Container>
      </Box>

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
                  name={user?.displayName || user?.email || ''}
                  src={user?.photoURL || ''}
                />
                <VStack align="start" gap={0}>
                  <Text fontSize="sm" fontWeight="medium">
                    {user?.displayName || 'Käyttäjä'}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    {user?.email}
                  </Text>
                </VStack>
              </HStack>
            </VStack>
          </DrawerHeader>
          <DrawerBody pt={6}>
            <VStack align="start" gap={4} w="full">
              <Button
                onClick={() => {
                  onAddItem?.();
                  onClose();
                }}
                w="full"
                justifyContent="flex-start"
                size="md"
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
                size="md"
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
                  size="md"
                  variant="outline"
                >
                  <Download size={16} />
                  Asenna sovellus
                </Button>
              )}
              <Box borderTop="1px" borderColor="gray.200" w="full" pt={4} mt={6}>
                <Button
                  variant="ghost"
                  onClick={handleSignOut}
                  w="full"
                  justifyContent="flex-start"
                  size="md"
                  colorPalette="red"
                >
                  <LogOut size={16} />
                  Kirjaudu ulos
                </Button>
              </Box>
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </DrawerRoot>
    </>
  );
}
