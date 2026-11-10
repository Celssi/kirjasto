import { createSystem, defaultConfig } from '@chakra-ui/react';

// Warm paper look shared with Paperi/Reseptori/Salisiili: cream canvas,
// off-white panels. Teal stays Kirjasto's accent; its solid shade is
// darkened to teal.700 so white text passes WCAG AA (5.5:1).
export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        heading: { value: `'Geist', sans-serif` },
        body: { value: `'Geist', sans-serif` },
      },
      colors: {
        bg: {
          canvas: { value: '#faf6ee' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: { value: '#faf6ee' },
          subtle: { value: '#faf6ee' },
          panel: { value: '#fffdf9' },
        },
        teal: {
          solid: { value: '{colors.teal.700}' },
          fg: { value: '{colors.teal.800}' },
          focusRing: { value: '{colors.teal.700}' },
        },
        orange: {
          solid: { value: '{colors.orange.700}' },
          fg: { value: '{colors.orange.800}' },
        },
        red: {
          solid: { value: '{colors.red.700}' },
          fg: { value: '{colors.red.700}' },
        },
      },
    },
  },
});
