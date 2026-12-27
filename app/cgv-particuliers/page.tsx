import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';
import { CONTRATS_PARTICULIERS, creationSiteOpen } from '@/lib/publication';

export const metadata: Metadata = {
  title: 'Conditions générales de vente aux particuliers | Powamekka',
  alternates: { canonical: '/cgv-particuliers' },
};

/** Répond 404 tant que les CGV particuliers validées ne figurent pas dans lib/publication.ts. */
export default function Page() {
  if (!CONTRATS_PARTICULIERS || !creationSiteOpen()) notFound();
  return <LegalPage doc={CONTRATS_PARTICULIERS.cgv} />;
}
