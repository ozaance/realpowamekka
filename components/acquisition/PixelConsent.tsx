'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadPixel, readChoice, revokePixel, saveChoice, type Choice } from '@/lib/meta-pixel';

/** Bandeau de consentement du pixel Meta. Rendu seulement si le pixel est configuré (voir lib/acquisition.ts). */
export default function PixelConsent({ pixelId }: { pixelId: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const choice = readChoice();
    if (choice === 'accepted') loadPixel(pixelId);
    if (choice === null) setOpen(true);
  }, [pixelId]);

  const choose = (choice: Choice) => {
    saveChoice(choice);
    setOpen(false);
    if (choice === 'accepted') loadPixel(pixelId);
    else revokePixel();
  };

  if (!open) {
    return (
      <p className="wrap cs-consent-again">
        <button type="button" onClick={() => setOpen(true)}>
          Gérer les cookies publicitaires
        </button>
      </p>
    );
  }

  return (
    <section className="cs-consent" aria-label="Cookies publicitaires">
      <p>
        Avec votre accord, un cookie de Meta (Facebook, Instagram) nous indique si nos publicités amènent des demandes
        de devis. Le site fonctionne de la même façon si vous refusez.{' '}
        <Link href="/confidentialite">Confidentialité</Link>
      </p>
      <div className="cs-consent-actions">
        <button type="button" onClick={() => choose('refused')}>Refuser</button>
        <button type="button" onClick={() => choose('accepted')}>Accepter</button>
      </div>
    </section>
  );
}
