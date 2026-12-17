import type { Moi } from './api';

/** Intervalle de mise à jour automatique de l'espace. */
export const INTERVALLE_SUIVI_MS = 8000;

/** Ce qui a changé entre deux visites de l'espace, en messages lisibles. */
export function changements(avant: Moi, apres: Moi): string[] {
  const messages: string[] = [];
  const connus = new Set(avant.autres.map((a) => a.id));
  for (const nouveau of apres.autres.filter((a) => !connus.has(a.id))) {
    messages.push(`🎉 ${nouveau.prenom} a rejoint le groupe`);
  }
  if (!avant.destinataire && apres.destinataire) {
    messages.push(`🎲 Le tirage a eu lieu : tu es le père Noël de ${apres.destinataire.prenom} !`);
  }
  if (!avant.enigmeAResoudre && apres.enigmeAResoudre && !apres.enigmeAResoudre.resolue) {
    messages.push('🧩 C’est l’heure ! Résous l’énigme de ton père Noël pour ouvrir ton cadeau.');
  }
  return messages;
}

export function notificationsDisponibles(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Notification du navigateur (si autorisée), utile quand l'onglet est en arrière-plan. */
export function notifierNavigateur(messages: string[]): void {
  if (!notificationsDisponibles() || Notification.permission !== 'granted' || messages.length === 0) return;
  try {
    new Notification('Lutin Codé', { body: messages.join('\n'), tag: 'lutin-code' });
  } catch {
    // certains navigateurs mobiles exigent un service worker : la notification dans la page suffit
  }
}
