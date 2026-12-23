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
          DEFAULT: {
            value: { base: '#faf6ee', _dark: '#252a32' },
          },
          canvas: {
            value: { base: '#faf6ee', _dark: '#1e2329' },
          },
          subtle: {
            value: { base: '#faf6ee', _dark: '#1e2329' },
          },
          panel: {
            value: { base: '#fffdf9', _dark: '#2d343e' },
          },
        },
        fg: {
          DEFAULT: {
            value: { base: '{colors.gray.900}', _dark: '{colors.gray.50}' },
          },
          muted: {
            value: { base: '{colors.gray.600}', _dark: '{colors.gray.200}' },
          },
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
