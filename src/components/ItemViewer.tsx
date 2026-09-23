'use client';

import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Link,
  Text,
  VStack,
} from '@chakra-ui/react';
import { ArrowLeft, Edit } from 'lucide-react';
import type { LibraryItem } from '@/types';
import { CategoryBadge } from '@/components/CategoryBadge';
import { CoverImage } from '@/components/CoverImage';

interface ItemViewerProps {
  item: LibraryItem;
  onEdit: () => void;
  onBack: () => void;
}

export default function ItemViewer({ item, onEdit, onBack }: ItemViewerProps) {
  return (
    <Container maxW="3xl" py={6}>
      <Button variant="ghost" mb={4} onClick={onBack}>
        <ArrowLeft size={16} />
        Takaisin listaan
      </Button>

      <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="lg" p={5}>
        <HStack align="start" gap={5} flexWrap="wrap">
          <CoverImage src={item.coverUrl} alt={item.title} size="lg" />
          <VStack align="start" gap={3} flex={1} minW="220px">
            <HStack gap={2} flexWrap="wrap">
              <CategoryBadge category={item.category} />
              {item.status === 'missing' && (
                <Text fontSize="sm" color="orange.600" fontWeight="medium">
                  Puuttuu hyllystä
                </Text>
              )}
            </HStack>
            <Heading size="lg">{item.title}</Heading>
            {item.creator && (
              <Text fontSize="lg" color="gray.700">
                {item.creator}
              </Text>
            )}
            {item.originalTitle && (
              <Text color="gray.600">Alkuperäinen: {item.originalTitle}</Text>
            )}
            <Text color="gray.600">
              {[
                item.year,
                item.seriesNumber && `nro ${item.seriesNumber}`,
                item.shelfCode && `hylly ${item.shelfCode}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {item.description && <Text>{item.description}</Text>}
            {item.notes && (
              <Text color="gray.700">
                <Text as="span" fontWeight="medium">
                  Muistiinpanot:{' '}
                </Text>
                {item.notes}
              </Text>
            )}
            {item.externalUrl && (
              <Link href={item.externalUrl} target="_blank" color="teal.600">
                Avaa lähde
              </Link>
            )}
            <Button onClick={onEdit} colorPalette="teal">
              <Edit size={16} />
              Muokkaa
            </Button>
          </VStack>
        </HStack>
      </Box>
    </Container>
  );
}
