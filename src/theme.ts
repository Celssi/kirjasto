import { createSystem, defaultConfig } from '@chakra-ui/react';

export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        heading: { value: `'Geist', sans-serif` },
        body: { value: `'Geist', sans-serif` },
      },
      colors: {
        bg: {
          canvas: { value: '#f6f3ee' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: { value: '#f6f3ee' },
          subtle: { value: '#f6f3ee' },
        },
      },
    },
  },
});
