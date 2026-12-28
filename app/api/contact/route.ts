import { NextResponse } from 'next/server';
import { describeEmailError, sendMail } from '@/lib/email';
import { PROFILS, PROJETS, RAPPEL_TEXTE, UTM_KEYS, pickUtm, type Profil, type Projet, type Utm } from '@/lib/leads';
import { clientIp, escapeHtml, rateLimit, singleLine } from '@/lib/security';

const LIMITS = { name: 100, email: 254, message: 5000, service: 80, phone: 30 };
const PHONE_RE = /^\+?[\d\s().-]{6,}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 5 demandes par IP et par tranche de 10 minutes. */
const RATE = { limit: 5, windowMs: 10 * 60 * 1000 };

/** Champs du formulaire court (/creation-site-internet) ; absents des autres formulaires. */
type Lead = { profil: Profil; projet: Projet; phone: string; rappel: boolean; utm: Utm };
type ContactInput = { name: string; email: string; message: string; service: string; lead?: Lead };

/** `undefined` : formulaire classique. Une valeur hors liste est refusée, jamais recopiée dans l'e-mail. */
function parseLead(r: Record<string, unknown>): { ok: true; value?: Lead } | { ok: false; error: string } {
  if (r.profil === undefined && r.projet === undefined) return { ok: true };
  if (typeof r.profil !== 'string' || !Object.hasOwn(PROFILS, r.profil)) return { ok: false, error: 'Profil invalide' };
  if (typeof r.projet !== 'string' || !Object.hasOwn(PROJETS, r.projet)) return { ok: false, error: 'Projet invalide' };
  const phone = typeof r.phone === 'string' ? singleLine(r.phone) : '';
  if (phone && (phone.length > LIMITS.phone || !PHONE_RE.test(phone))) return { ok: false, error: 'Téléphone invalide' };
  const rappel = r.rappel === 'oui';
  if (rappel && !phone) return { ok: false, error: 'Téléphone manquant' };
  return { ok: true, value: { profil: r.profil as Profil, projet: r.projet as Projet, phone, rappel, utm: pickUtm(r.utm) } };
}

function parseInput(raw: unknown): { ok: true; value: ContactInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Requête invalide' };
  const r = raw as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

  const name = singleLine(str(r.name));
  const email = str(r.email);
  const message = str(r.message);
  const service = singleLine(str(r.service));

  const lead = parseLead(r);
  if (!lead.ok) return lead;

  // Le message est facultatif dans le formulaire court : le type de projet suffit pour répondre.
  if (!name || !email || (!message && !lead.value)) return { ok: false, error: 'Champs manquants' };
  if (name.length > LIMITS.name) return { ok: false, error: 'Nom trop long' };
  if (email.length > LIMITS.email || !EMAIL_RE.test(email)) return { ok: false, error: 'Email invalide' };
  if (message.length > LIMITS.message) return { ok: false, error: 'Message trop long' };
  if (service.length > LIMITS.service) return { ok: false, error: 'Service invalide' };

  return { ok: true, value: { name, email, message, service, lead: lead.value } };
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
  }

  // Honeypot : champ invisible pour un humain. Un robot qui le remplit reçoit
  // une réponse de succès, sans qu'aucun email ne parte.
  const trap = (body as Record<string, unknown> | null)?.hp_extra;
  if (typeof trap === 'string' && trap.trim() !== '') {
    console.warn('[contact] honeypot rempli, demande ignorée');
    return NextResponse.json({ success: true });
  }

  if (!rateLimit(`contact:${clientIp(req)}`, RATE.limit, RATE.windowMs)) {
    return NextResponse.json(
      { error: 'Trop de demandes. Réessayez dans quelques minutes.' },
      { status: 429 }
    );
  }

  const parsed = parseInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { name, email, message, service, lead } = parsed.value;
  const n = escapeHtml(name);
  const e = escapeHtml(email);
  const m = escapeHtml(message).replace(/\n/g, '<br>');
  const s = escapeHtml(service);
  const leadRows = lead
    ? [
        ['Profil', PROFILS[lead.profil]],
        ['Projet', PROJETS[lead.projet]],
        ['Téléphone', lead.phone || 'Non renseigné'],
        [
          'Rappel',
          lead.rappel
            ? `Demandé le ${new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' })}, case cochée : « ${RAPPEL_TEXTE} »`
            : 'Non demandé : répondre par e-mail, ne pas appeler',
        ],
        ...UTM_KEYS.flatMap((k) => (lead.utm[k] ? [[k, lead.utm[k]]] : [])),
      ]
        .map(
          ([label, value]) =>
            `<tr><td style="padding:12px 0;border-bottom:1px solid #eee;color:#888;font-size:13px">${escapeHtml(label)}</td><td style="padding:12px 0;border-bottom:1px solid #eee;color:#1c1813">${escapeHtml(value)}</td></tr>`
        )
        .join('')
    : '';

  try {
    await sendMail({
      replyTo: email,
      subject: `Nouvelle demande : ${service || 'Site web'}${lead ? ` (${PROFILS[lead.profil]})` : ''}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:32px">
          <h2 style="color:#1c1813;margin-bottom:8px">Nouvelle demande de contact</h2>
          <p style="color:#888;font-size:13px;margin-bottom:32px">Via powamekka.com${s ? ', ' + s : ''}</p>
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="padding:12px 0;border-bottom:1px solid #eee;color:#888;font-size:13px;width:120px">Nom</td><td style="padding:12px 0;border-bottom:1px solid #eee;color:#1c1813">${n}</td></tr>
            <tr><td style="padding:12px 0;border-bottom:1px solid #eee;color:#888;font-size:13px">Email</td><td style="padding:12px 0;border-bottom:1px solid #eee"><a href="mailto:${e}" style="color:#b8975a">${e}</a></td></tr>${leadRows}
            <tr><td style="padding:12px 16px 0 0;color:#888;font-size:13px;vertical-align:top">Message</td><td style="padding:16px 0 0;color:#1c1813;line-height:1.6">${m || 'Aucun message'}</td></tr>
          </table>
          <div style="margin-top:32px;padding-top:24px;border-top:1px solid #eee">
            <a href="mailto:${e}" style="background:#1c1813;color:#fff;padding:12px 24px;border-radius:18px;text-decoration:none;font-size:13px">Répondre à ${n}</a>
          </div>
        </div>
      `,
    });
  } catch (err) {
    // Le prestataire a refusé l'envoi : surtout ne pas afficher « Message envoyé ».
    console.error('[contact] envoi impossible', describeEmailError(err));
    return NextResponse.json(
      { error: "L'envoi a échoué. Réessayez ou écrivez-nous directement." },
      { status: 502 }
    );
  }

  return NextResponse.json({ success: true });
}
