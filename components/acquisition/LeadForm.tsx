'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { PROFILS, PROJETS, RAPPEL_TEXTE, utmFromSearch } from '@/lib/leads';
import { trackMeta } from '@/lib/meta-pixel';
import WhatsAppLink from './WhatsAppLink';

type Status = 'idle' | 'sending' | 'sent' | 'error' | 'limited' | 'invalid';

const ERRORS: Partial<Record<Status, string>> = {
  limited: 'Trop de demandes envoyées. Réessayez dans quelques minutes ou écrivez-nous sur WhatsApp.',
  invalid: 'Un champ n’est pas valide. Vérifiez votre e-mail et votre téléphone.',
  error: 'L’envoi n’a pas abouti. Réessayez ou écrivez-nous sur WhatsApp.',
};

export default function LeadForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [rappel, setRappel] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === 'sent') doneRef.current?.focus();
  }, [status]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === 'sending') return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, service: 'Création de site internet', utm: utmFromSearch(location.search) }),
      });
      if (res.ok) {
        trackMeta('Lead');
        setStatus('sent');
      } else {
        setStatus(res.status === 429 ? 'limited' : res.status === 400 ? 'invalid' : 'error');
      }
    } catch {
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div className="cs-sent" ref={doneRef} tabIndex={-1} role="status">
        <h3>Votre demande est envoyée.</h3>
        <p>{rappel ? 'Nous vous rappelons au sujet de votre projet, ou nous vous répondons par e-mail.' : 'Nous vous répondons personnellement par e-mail.'} Cette demande ne vous engage à rien.</p>
      </div>
    );
  }

  const error = ERRORS[status];
  return (
    <form className="cs-form" onSubmit={submit}>
      <fieldset>
        <legend>Vous êtes</legend>
        <div className="cs-choice">
          {Object.entries(PROFILS).map(([value, label]) => (
            <label key={value}>
              <input type="radio" name="profil" value={value} required />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="cs-field">
        <span>Votre projet</span>
        <select name="projet" required defaultValue="">
          <option value="" disabled>Choisir</option>
          {Object.entries(PROJETS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>

      <label className="cs-field">
        <span>Nom et prénom</span>
        <input name="name" type="text" required maxLength={100} autoComplete="name" />
      </label>

      <div className="cs-pair">
        <label className="cs-field">
          <span>E-mail</span>
          <input name="email" type="email" required maxLength={254} autoComplete="email" />
        </label>
        <label className="cs-field">
          <span>{rappel ? 'Téléphone' : 'Téléphone (facultatif)'}</span>
          <input name="phone" type="tel" required={rappel} maxLength={30} autoComplete="tel" />
        </label>
      </div>

      <label className="cs-check">
        <input type="checkbox" name="rappel" value="oui" checked={rappel} onChange={(e) => setRappel(e.target.checked)} />
        <span>{RAPPEL_TEXTE}</span>
      </label>

      <label className="cs-field">
        <span>Quelques mots sur votre projet (facultatif)</span>
        <textarea name="message" rows={3} maxLength={5000} />
      </label>

      {/* Champ piège : invisible et hors tabulation, seul un robot le remplit. */}
      <div aria-hidden="true" className="cs-trap">
        <label htmlFor="cs-hp">Ne pas remplir ce champ</label>
        <input id="cs-hp" name="hp_extra" type="text" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" />
      </div>

      {error && <p className="cs-error" role="alert">{error}</p>}

      <div className="cs-actions">
        <button type="submit" className="cs-btn" disabled={status === 'sending'}>
          {status === 'sending' ? 'Envoi en cours' : 'Demander mon devis gratuit'}
        </button>
        <WhatsAppLink className="cs-link">Écrire sur WhatsApp</WhatsAppLink>
      </div>
      <p className="cs-small">
        Sans demande de rappel, nous vous répondons par e-mail. Vos informations servent à répondre à votre demande. <Link href="/confidentialite">Confidentialité</Link>
      </p>
    </form>
  );
}
