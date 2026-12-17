/** Textes des notifications, sans dépendance : faciles à relire et à tester. */
export type Message = { sujet: string; texte: string; bouton: string };

export const messages = {
  bienvenue: (prenom: string, groupe: string): Message => ({
    sujet: `🎅 Ton lien personnel pour « ${groupe} »`,
    texte: `Bonjour ${prenom} ! Tu recevras ici les nouvelles de ton Super Secret Santa. Garde ce mail : le bouton ouvre directement ton espace, depuis n'importe quel appareil.`,
    bouton: 'Ouvrir mon espace',
  }),
  tirage: (prenom: string, groupe: string): Message => ({
    sujet: `🎲 Le tirage de « ${groupe} » a eu lieu !`,
    texte: `${prenom}, ton père Noël t'a préparé une énigme. Résous-la pour qu'il découvre à qui il offre son cadeau… et va voir si ton propre destinataire a trouvé la tienne.`,
    bouton: 'Résoudre mon énigme',
  }),
  destinataireRevele: (prenom: string, groupe: string): Message => ({
    sujet: '🔓 Ton énigme a été résolue !',
    texte: `${prenom}, ton destinataire a résolu ton énigme dans « ${groupe} ». Découvre à qui tu offres ton cadeau et ce qui lui ferait plaisir.`,
    bouton: 'Découvrir mon destinataire',
  }),
  relanceEnigme: (prenom: string, groupe: string): Message => ({
    sujet: `⏳ « ${groupe} » attend ton énigme`,
    texte: `${prenom}, le tirage ne peut pas avoir lieu tant que tout le monde n'a pas écrit son énigme. Il ne manque plus que toi (ou presque) !`,
    bouton: 'Écrire mon énigme',
  }),
  cadeauDepose: (prenom: string, groupe: string, ouverture: string): Message => ({
    sujet: '🎁 Un cadeau t’attend sous le sapin !',
    texte: `${prenom}, ton père Noël secret de « ${groupe} » t'a déposé un cadeau. Tu pourras le déballer ${ouverture}. Interdit de secouer le paquet !`,
    bouton: 'Voir le compte à rebours',
  }),
  cadeauxOuverts: (prenom: string, groupe: string): Message => ({
    sujet: '🎄 C’est l’heure de déballer ton cadeau !',
    texte: `${prenom}, le grand moment est arrivé dans « ${groupe} » : ton cadeau t'attend, il n'y a plus qu'à tirer sur le ruban.`,
    bouton: 'Déballer mon cadeau',
  }),
  relanceResolution: (prenom: string, groupe: string): Message => ({
    sujet: `🧩 Ton père Noël attend dans « ${groupe} »`,
    texte: `${prenom}, ton père Noël ne sait toujours pas à qui il offre : résous son énigme pour le libérer !`,
    bouton: 'Résoudre mon énigme',
  }),
};

/** Messages publics pour le canal Slack : jamais de lien personnel ni de qui offre à qui. */
export const annonces = {
  connexion: (groupe: string) => `🎄 Super Secret Santa est branché sur ce canal pour « ${groupe} ». Ho ho ho !`,
  arrivee: (prenom: string, groupe: string, total: number) => `🎉 *${prenom}* a rejoint « ${groupe} » (${total} participants).`,
  tirage: (groupe: string, total: number) =>
    `🎲 Le tirage de « ${groupe} » a eu lieu ! ${total} pères Noël ont chacun une énigme à faire résoudre. Allez voir votre espace.`,
  progression: (groupe: string, trouves: number, total: number) =>
    trouves === total
      ? `🎁 Tous les pères Noël de « ${groupe} » connaissent leur destinataire. Joyeux Noël !`
      : `🔓 Une énigme de plus résolue dans « ${groupe} » : ${trouves}/${total} pères Noël connaissent leur destinataire.`,
  ouverture: (groupe: string) => `🎄 Dans « ${groupe} », c'est l'heure de déballer les cadeaux ! Joyeux Noël 🎁`,
  relance: (groupe: string, attente: string[], avantTirage: boolean) =>
    avantTirage
      ? `⏳ « ${groupe} » attend encore l'énigme de : ${attente.join(', ')}.`
      : `🧩 Il reste ${attente.length} énigme(s) à résoudre dans « ${groupe} ». Courage !`,
};

const echapper = (texte: string) =>
  texte.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Version HTML d'un e-mail, aux couleurs du pull de Noël. */
export function courrielHtml(message: Message, lien: string): string {
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#0b5a34;font-family:Trebuchet MS,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#f3e3c3;border:5px solid #c8102e;border-radius:12px">
<tr><td style="background:#c8102e;color:#fff6e5;text-align:center;font-size:20px;letter-spacing:4px;padding:8px">❄ 🦌 ❄ 🎄 ❄ 🦌 ❄</td></tr>
<tr><td style="padding:24px;color:#2a1208">
<h1 style="margin:0 0 12px;font-size:22px;color:#c8102e">${echapper(message.sujet)}</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5">${echapper(message.texte)}</p>
<p style="margin:0 0 20px;text-align:center"><a href="${echapper(lien)}" style="display:inline-block;background:#c8102e;color:#fff6e5;text-decoration:none;font-weight:bold;padding:12px 20px;border:3px solid #2a1208;border-radius:8px">${echapper(message.bouton)}</a></p>
<p style="margin:0;font-size:12px;color:#6b4a2b">Ce lien est personnel : ne le transfère pas, il ouvre ton espace Super Secret Santa.</p>
</td></tr></table></td></tr></table></body></html>`;
}

export function courrielTexte(message: Message, lien: string): string {
  return `${message.texte}\n\n${message.bouton} : ${lien}\n\nCe lien est personnel : ne le transfère pas.`;
}
