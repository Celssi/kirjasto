import type { Metadata } from 'next';
import HomePage from '@/components/HomePage';

export const metadata: Metadata = {
  title: 'Kirjasto - Yhteinen kotikirjasto',
  description: 'Yhteinen kirja-, levy- ja elokuvakirjasto',
};

export default function Page() {
  return <HomePage />;
}
