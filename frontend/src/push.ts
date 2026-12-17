import { api } from './api';

export type EtatPush = 'indisponible' | 'desactive' | 'active' | 'refuse';

/** Le navigateur sait-il recevoir des notifications web ? (Sur iPhone : seulement une fois le site ajouté à l'écran d'accueil.) */
export function pushPossible(): boolean {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** Clé VAPID (base64url) convertie pour PushManager.subscribe. */
export function versOctets(cle: string): Uint8Array<ArrayBuffer> {
  const base64 = (cle + '='.repeat((4 - (cle.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const brut = atob(base64);
  const octets = new Uint8Array(new ArrayBuffer(brut.length));
  for (let i = 0; i < brut.length; i++) octets[i] = brut.charCodeAt(i);
  return octets;
}

async function inscription(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register('/sw.js');
}

export async function etatPush(): Promise<EtatPush> {
  if (!pushPossible() || !(await api.clePush()).cle) return 'indisponible';
  if (Notification.permission === 'denied') return 'refuse';
  const abonnement = await (await inscription()).pushManager.getSubscription();
  return abonnement ? 'active' : 'desactive';
}

/** Demande l'autorisation, abonne cet appareil et l'enregistre auprès du serveur. */
export async function activerPush(): Promise<EtatPush> {
  const { cle } = await api.clePush();
  if (!pushPossible() || !cle) return 'indisponible';
  if ((await Notification.requestPermission()) !== 'granted') return 'refuse';
  const enregistrement = await inscription();
  const abonnement = await enregistrement.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versOctets(cle) });
  await api.abonnerPush(abonnement.toJSON());
  return 'active';
}

export async function desactiverPush(): Promise<EtatPush> {
  const abonnement = await (await inscription()).pushManager.getSubscription();
  if (abonnement) {
    await api.desabonnerPush(abonnement.endpoint);
    await abonnement.unsubscribe();
  }
  return 'desactive';
}

/**
 * À l'entrée dans un espace : abonne cet appareil sans bouton. Si l'autorisation est encore à donner,
 * la fenêtre du navigateur s'ouvre ; les navigateurs qui exigent un geste (Firefox, Safari) l'ouvrent
 * au premier clic ou à la première touche. Rien ne se passe si les notifications ont été refusées.
 */
export async function activerPushAuto(): Promise<EtatPush> {
  const etat = await etatPush();
  if (etat === 'indisponible' || etat === 'refuse') return etat;
  // Déjà autorisé : (ré)abonne cet appareil pour ce groupe, sans rien demander
  if (Notification.permission === 'granted') return activerPush();
  try {
    if ((await activerPush()) === 'active') return 'active';
  } catch {
    // demande refusée faute de geste : on réessaie au premier geste
  }
  if (Notification.permission !== 'default') return 'refuse';
  const auPremierGeste = () => {
    window.removeEventListener('pointerdown', auPremierGeste);
    window.removeEventListener('keydown', auPremierGeste);
    void activerPush().catch(() => undefined);
  };
  window.addEventListener('pointerdown', auPremierGeste);
  window.addEventListener('keydown', auPremierGeste);
  return 'desactive';
}
