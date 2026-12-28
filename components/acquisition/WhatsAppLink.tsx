'use client';

import type { ReactNode } from 'react';
import { trackMeta } from '@/lib/meta-pixel';

const HREF = `https://wa.me/33635097980?text=${encodeURIComponent(
  'Bonjour, je souhaite un devis pour la création d’un site internet.',
)}`;

export default function WhatsAppLink({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <a className={className} href={HREF} target="_blank" rel="noopener noreferrer" onClick={() => trackMeta('Contact')}>
      {children}
    </a>
  );
}
