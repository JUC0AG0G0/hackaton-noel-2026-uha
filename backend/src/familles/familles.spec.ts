import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { FindOperator, Repository } from 'typeorm';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConfigService } from '@nestjs/config';
import { vi } from 'vitest';
import { CoffreJetons } from '../notifications/coffre-jetons';
import type { NotificationsService } from '../notifications/notifications.service';
import type { PushService } from '../notifications/push.service';
import { Famille } from './famille.entity';
import { FamillesController } from './familles.controller';
import { FamillesService } from './familles.service';
import { Membre } from './membre.entity';

/** Fausse base en mémoire : juste ce que le service utilise. */
function fausseBase() {
  const familles = new Map<string, Famille>();
  const membres = new Map<string, Membre>();
  const correspond = (m: Membre, where: Record<string, unknown>) =>
    Object.entries(where).every(([cle, val]) =>
      cle === 'famille' ? m.famille.id === (val as { id: string }).id : (m as unknown as Record<string, unknown>)[cle] === val,
    );
  const repoFamilles = {
    save: async (f: Partial<Famille>) => {
      const enregistre = { creeLe: new Date('2026-12-01T00:00:00Z'), ...f, id: f.id ?? randomUUID() } as Famille;
      familles.set(enregistre.id, enregistre);
      return enregistre;
    },
    update: async ({ id }: { id: string }, modif: Partial<Famille>) => Object.assign(familles.get(id)!, modif),
    findOne: async ({ where }: { where: { codeInvitation: string } }) =>
      [...familles.values()].find((f) => f.codeInvitation === where.codeInvitation) ?? null,
    find: async ({ where }: { where: { creeLe: FindOperator<Date> } }) =>
      [...familles.values()].filter((f) => !f.ouvertureLe && f.creeLe < (where.creeLe.value as Date)),
    delete: async (critere: { dateEvenement?: FindOperator<string>; ouvertureLe?: FindOperator<Date>; id?: FindOperator<string[]> }) => {
      const doitPartir = (f: Famille) => {
        if (critere.id) return (critere.id.value as unknown as string[]).includes(f.id);
        if (critere.ouvertureLe) return !!f.ouvertureLe && f.ouvertureLe < (critere.ouvertureLe.value as Date);
        return f.dateEvenement !== null && f.dateEvenement < (critere.dateEvenement!.value as string);
      };
      let affected = 0;
      for (const f of [...familles.values()]) {
        if (doitPartir(f)) {
          familles.delete(f.id);
          for (const m of [...membres.values()]) if (m.famille.id === f.id) membres.delete(m.id);
          affected++;
        }
      }
      return { affected };
    },
  };
  const repoMembres = {
    save: async (m: Partial<Membre> | Membre[]) => {
      for (const un of Array.isArray(m) ? m : [m]) {
        const id = un.id ?? randomUUID();
        membres.set(id, Object.assign(membres.get(id) ?? {}, un, { id }) as Membre);
      }
      return m;
    },
    findOne: async ({ where }: { where: Record<string, unknown> }) => {
      const m = [...membres.values()].find((x) => correspond(x, where));
      return m ? { ...m, famille: { ...familles.get(m.famille.id)! } } : null;
    },
    find: async ({ where }: { where: Record<string, unknown> }) =>
      [...membres.values()].filter((x) => correspond(x, where)).map((m) => ({ ...m })).sort((a, b) => a.prenom.localeCompare(b.prenom)),
    update: async ({ id }: { id: string }, modif: Partial<Membre>) => Object.assign(membres.get(id)!, modif),
    delete: async ({ id }: { id: string }) => membres.delete(id),
  };
  return { familles, membres, repoFamilles, repoMembres };
}

const enigme = (solution = 'sapin') => ({ type: 'devinette' as const, scenario: 'Dans la forêt…', question: 'Quel arbre ?', solution, indice: 'Il a des aiguilles' });

describe('Super Secret Santa (service)', () => {
  let base: ReturnType<typeof fausseBase>;
  let service: FamillesService;
  let notifier: Record<string, ReturnType<typeof vi.fn>>;
  const coffre = new CoffreJetons(new ConfigService({ APP_SECRET: 'secret-de-test', SITE_URL: 'https://noel.test' }));
  const bearer = (jeton: string) => `Bearer ${jeton}`;
  const connecter = (jeton: string) => service.authentifier(bearer(jeton));

  beforeEach(() => {
    base = fausseBase();
    notifier = {
      bienvenue: vi.fn(),
      arrivee: vi.fn(),
      tirage: vi.fn(),
      destinataireRevele: vi.fn(),
      relance: vi.fn(),
      connecterSlack: vi.fn().mockResolvedValue(true),
    };
    service = new FamillesService(
      base.repoFamilles as unknown as Repository<Famille>,
      base.repoMembres as unknown as Repository<Membre>,
      coffre,
      notifier as unknown as NotificationsService,
      (max: number) => max - 1,
    );
  });

  async function familleDeTrois() {
    const { jeton: jAdmin } = await service.creer({ nom: ' Famille ', evenement: 'Réveillon', dateEvenement: '2999-12-24', prenom: ' Jules ' });
    let admin = await connecter(jAdmin);
    const b = await service.ajouterMembre(admin, { prenom: 'Bob' });
    const c = await service.ajouterMembre(admin, { prenom: 'Cléa' });
    return { jAdmin, admin, b, c };
  }

  it('crée une famille dont le créateur est administrateur', async () => {
    const { admin, b } = await familleDeTrois();
    expect(admin.estAdmin).toBe(true);
    expect(admin.prenom).toBe('Jules');
    expect(admin.famille.nom).toBe('Famille');
    expect(b.jeton).toMatch(/^[\w-]{43}$/);
    // Le jeton n'est jamais stocké en clair
    expect(JSON.stringify([...base.membres.values()])).not.toContain(b.jeton);
  });

  it('refuse une date passée, un jeton invalide et un non-admin', async () => {
    await expect(service.creer({ nom: 'x', evenement: 'x', dateEvenement: '2000-01-01', prenom: 'x' })).rejects.toThrow(BadRequestException);
    await expect(service.authentifier(undefined)).rejects.toThrow(UnauthorizedException);
    await expect(service.authentifier('Bearer inconnu')).rejects.toThrow(UnauthorizedException);
    const { b } = await familleDeTrois();
    const bob = await connecter(b.jeton);
    await expect(service.ajouterMembre(bob, { prenom: 'Z' })).rejects.toThrow(ForbiddenException);
    await expect(service.etat(bob)).rejects.toThrow(ForbiddenException);
  });

  it('enregistre préférences et énigme, sans jamais renvoyer la solution', async () => {
    const { admin, b, c } = await familleDeTrois();
    const bob = await connecter(b.jeton);
    await service.majPreferences(bob, { refus: [c.id, c.id], interets: ['Lecture'] });
    await service.majEnigme(bob, enigme());
    const vue = await service.moi(await connecter(b.jeton));
    expect(vue.membre.refus).toEqual([c.id]);
    expect(vue.membre.interets).toEqual(['Lecture']);
    expect(vue.membre.enigme).toMatchObject({ question: 'Quel arbre ?', indice: 'Il a des aiguilles' });
    expect(vue.autres.map((a) => a.prenom)).toEqual(['Cléa', 'Jules']);
    expect(vue.destinataire).toBeNull();
    expect(vue.enigmeAResoudre).toBeNull();
    expect(JSON.stringify(vue)).not.toMatch(/sapin|empreinte|sel/);
    await expect(service.majPreferences(bob, { refus: [b.id], interets: [] })).rejects.toThrow(BadRequestException);
    await expect(service.majPreferences(bob, { refus: [randomUUID()], interets: [] })).rejects.toThrow(BadRequestException);
    // Refuser tout le monde rendrait le tirage impossible
    await expect(service.majPreferences(bob, { refus: [c.id, admin.id], interets: [] })).rejects.toThrow('au moins une personne');
    await expect(service.majEnigme(bob, { ...enigme(), type: 'cadenas', solution: 'abc' })).rejects.toThrow('cadenas');
    expect(admin).toBeDefined();
  });

  it('explique ce qui bloque le tirage', async () => {
    const { jAdmin, admin, b, c } = await familleDeTrois();
    expect((await service.etat(admin)).raison).toBe('Énigme manquante : Bob, Cléa, Jules');
    for (const j of [jAdmin, b.jeton, c.jeton]) await service.majEnigme(await connecter(j), enigme());
    // Personne ne veut gâter Cléa
    await service.majPreferences(await connecter(jAdmin), { refus: [c.id], interets: [] });
    await service.majPreferences(await connecter(b.jeton), { refus: [c.id], interets: [] });
    const etat = await service.etat(admin);
    expect(etat).toMatchObject({ sansPereNoel: ['Cléa'], peutTirer: false, raison: 'Certains refus rendent le tirage impossible' });
    await expect(service.tirage(admin)).rejects.toThrow(ConflictException);
    await service.retirerMembre(admin, c.id);
    expect((await service.etat(admin)).raison).toBe('Il faut au moins 3 membres');
    expect((await connecter(jAdmin)).refus).toEqual([]);
  });

  it('tire, fait résoudre l’énigme puis révèle le destinataire', async () => {
    const { jAdmin, admin, b, c } = await familleDeTrois();
    const jetons = [jAdmin, b.jeton, c.jeton];
    for (const [i, j] of jetons.entries()) await service.majEnigme(await connecter(j), enigme(`mot${i}`));
    expect((await service.etat(admin)).peutTirer).toBe(true);
    await service.tirage(await connecter(jAdmin));

    // Chacun offre à quelqu'un d'autre, une seule fois
    const destinataires = [...base.membres.values()].map((m) => m.destinataireId);
    expect(new Set(destinataires).size).toBe(3);

    const pereNoelDe = (id: string) => [...base.membres.values()].find((m) => m.destinataireId === id)!;
    const santaDeBob = pereNoelDe(b.id);
    const jetonSanta = jetons[[admin.id, b.id, c.id].indexOf(santaDeBob.id)];
    const solution = `mot${[admin.id, b.id, c.id].indexOf(santaDeBob.id)}`;

    // Avant résolution : le père Noël ne voit pas son destinataire, Bob ne voit pas le nom de son père Noël
    expect((await service.moi(await connecter(jetonSanta))).destinataire).toEqual({ verrouille: true });
    const vueBob = await service.moi(await connecter(b.jeton));
    expect(vueBob.enigmeAResoudre).toMatchObject({ question: 'Quel arbre ?', indice: null, resolue: false });
    expect(JSON.stringify(vueBob)).not.toContain(santaDeBob.prenom === 'Bob' ? '@@' : `"destinataireId"`);

    for (let i = 1; i <= 3; i++) {
      const r = await service.repondre(await connecter(b.jeton), 'faux');
      expect(r).toEqual({ correct: false, tentatives: i, indice: i >= 3 ? 'Il a des aiguilles' : null });
    }
    expect((await service.moi(await connecter(b.jeton))).enigmeAResoudre?.indice).toBe('Il a des aiguilles');
    expect(await service.repondre(await connecter(b.jeton), solution.toUpperCase())).toMatchObject({ correct: true });
    expect(await service.repondre(await connecter(b.jeton), 'peu importe')).toMatchObject({ correct: true });

    const vueSanta = await service.moi(await connecter(jetonSanta));
    expect(vueSanta.destinataire).toEqual({ verrouille: false, prenom: 'Bob', interets: [] });

    // Plus rien n'est modifiable après le tirage
    await expect(service.majEnigme(await connecter(b.jeton), enigme())).rejects.toThrow(ConflictException);
    await expect(service.ajouterMembre(await connecter(jAdmin), { prenom: 'Z' })).rejects.toThrow(ConflictException);
    expect((await service.etat(await connecter(jAdmin))).raison).toBe('Le tirage a déjà eu lieu');
  });

  it('refuse de répondre avant le tirage et de retirer un membre inconnu ou l’admin', async () => {
    const { admin, b } = await familleDeTrois();
    await expect(service.repondre(await connecter(b.jeton), 'x')).rejects.toThrow(ConflictException);
    await expect(service.retirerMembre(admin, randomUUID())).rejects.toThrow(NotFoundException);
    await expect(service.retirerMembre(admin, admin.id)).rejects.toThrow(BadRequestException);
  });

  it('signale un tirage impossible malgré une analyse sans blocage évident', async () => {
    const { jAdmin, admin, b, c } = await familleDeTrois();
    const d = await service.ajouterMembre(admin, { prenom: 'Dan' });
    for (const j of [jAdmin, b.jeton, c.jeton, d.jeton]) await service.majEnigme(await connecter(j), enigme());
    // Jules, Bob et Cléa ne veulent offrir qu'à Dan
    await service.majPreferences(await connecter(jAdmin), { refus: [b.id, c.id], interets: [] });
    await service.majPreferences(await connecter(b.jeton), { refus: [admin.id, c.id], interets: [] });
    await service.majPreferences(await connecter(c.jeton), { refus: [admin.id, b.id], interets: [] });
    expect((await service.etat(admin)).peutTirer).toBe(true);
    await expect(service.tirage(admin)).rejects.toThrow('Aucune répartition');
  });

  it('laisse chacun rejoindre la famille par le lien commun avec son prénom', async () => {
    const { admin, jAdmin } = await familleDeTrois();
    const { codeInvitation } = await service.etat(admin);
    expect(await service.infosInvitation(codeInvitation)).toEqual({ nom: 'Famille', evenement: 'Réveillon', dateEvenement: '2999-12-24', ouverte: true });
    const { jeton } = await service.rejoindre(codeInvitation, ' Dan ');
    expect((await connecter(jeton)).prenom).toBe('Dan');
    await expect(service.rejoindre(codeInvitation, 'CLÉA')).rejects.toThrow('déjà');
    await expect(service.infosInvitation('inconnu')).rejects.toThrow(NotFoundException);

    // Changer le lien coupe l'ancien
    const { codeInvitation: nouveau } = await service.changerLienFamille(await connecter(jAdmin));
    await expect(service.rejoindre(codeInvitation, 'Eve')).rejects.toThrow(NotFoundException);
    expect((await service.etat(await connecter(jAdmin))).codeInvitation).toBe(nouveau);
  });

  it('crée le lien commun d’une ancienne famille et ferme les inscriptions après le tirage', async () => {
    const { jAdmin, admin, b, c } = await familleDeTrois();
    base.familles.get(admin.famille.id)!.codeInvitation = null;
    const { codeInvitation } = await service.etat(await connecter(jAdmin));
    expect(codeInvitation).toMatch(/^[\w-]{43}$/);
    for (const j of [jAdmin, b.jeton, c.jeton]) await service.majEnigme(await connecter(j), enigme());
    await service.tirage(await connecter(jAdmin));
    expect((await service.infosInvitation(codeInvitation)).ouverte).toBe(false);
    await expect(service.rejoindre(codeInvitation, 'Zoé')).rejects.toThrow(ConflictException);
  });

  it('donne un nouveau lien personnel à un membre qui a perdu le sien', async () => {
    const { admin, b } = await familleDeTrois();
    const { prenom, jeton } = await service.nouveauLien(admin, b.id);
    expect(prenom).toBe('Bob');
    expect((await connecter(jeton)).id).toBe(b.id);
    await expect(connecter(b.jeton)).rejects.toThrow(UnauthorizedException);
    await expect(service.nouveauLien(admin, randomUUID())).rejects.toThrow(NotFoundException);
  });

  it('crée un groupe sans date', async () => {
    const { jeton } = await service.creer({ nom: 'Les collègues', evenement: 'Pot', prenom: 'Zoé' });
    const vue = await service.moi(await connecter(jeton));
    expect(vue.famille).toMatchObject({ nom: 'Les collègues', dateEvenement: null });
    expect(vue.famille.ouvertureLe).toMatch(/-12-24T23:00:00.000Z$/);
  });

  it('garde le lien personnel chiffré pour pouvoir le renvoyer', async () => {
    const { b } = await familleDeTrois();
    const stocke = base.membres.get(b.id)!;
    expect(stocke.jetonChiffre).not.toContain(b.jeton);
    expect(coffre.lienPersonnel(stocke.jetonChiffre)).toBe(`https://noel.test/rejoindre/${b.jeton}`);
    expect(notifier.arrivee).toHaveBeenCalledWith(expect.objectContaining({ nom: 'Famille' }), 'Cléa', 3);
  });

  it('enregistre l’e-mail, envoie le lien de bienvenue une seule fois, et permet de l’effacer', async () => {
    const { b } = await familleDeTrois();
    await service.majContact(await connecter(b.jeton), '  Bob@Exemple.FR ');
    expect(base.membres.get(b.id)!.email).toBe('bob@exemple.fr');
    expect(notifier.bienvenue).toHaveBeenCalledTimes(1);
    await service.majContact(await connecter(b.jeton), 'bob@exemple.fr');
    expect(notifier.bienvenue).toHaveBeenCalledTimes(1);
    expect((await service.moi(await connecter(b.jeton))).membre.email).toBe('bob@exemple.fr');
    await service.majContact(await connecter(b.jeton), null);
    expect(base.membres.get(b.id)!.email).toBeNull();
  });

  it('branche le canal Slack après un message de test, et le débranche', async () => {
    const { jAdmin } = await familleDeTrois();
    await service.majSlack(await connecter(jAdmin), 'https://hooks.slack.com/services/T0/B0/abcdefghij');
    const etat = await service.etat(await connecter(jAdmin));
    expect(etat.slackConnecte).toBe(true);
    expect(JSON.stringify(etat)).not.toContain('hooks.slack.com');
    notifier.connecterSlack.mockResolvedValueOnce(false);
    await expect(service.majSlack(await connecter(jAdmin), 'https://hooks.slack.com/services/T0/B0/mauvais000')).rejects.toThrow('Slack refuse');
    await service.majSlack(await connecter(jAdmin), null);
    expect((await service.etat(await connecter(jAdmin))).slackConnecte).toBe(false);
  });

  it('relance ceux qui n’ont pas écrit leur énigme, puis ceux qui n’ont pas résolu celle de leur père Noël', async () => {
    const { jAdmin, admin, b, c } = await familleDeTrois();
    await service.majEnigme(await connecter(jAdmin), enigme('mot'));
    expect(await service.relancer(await connecter(jAdmin))).toEqual({ relances: 2 });
    expect(notifier.relance).toHaveBeenLastCalledWith(expect.anything(), [expect.objectContaining({ prenom: 'Bob' }), expect.objectContaining({ prenom: 'Cléa' })], true);
    for (const j of [b.jeton, c.jeton]) await service.majEnigme(await connecter(j), enigme('mot'));
    await service.tirage(await connecter(jAdmin));
    expect(notifier.tirage).toHaveBeenCalledWith(expect.anything(), expect.arrayContaining([expect.objectContaining({ prenom: 'Bob' })]));
    expect(await service.relancer(await connecter(jAdmin))).toEqual({ relances: 3 });
    expect(notifier.relance).toHaveBeenLastCalledWith(expect.anything(), expect.any(Array), false);
    for (const j of [jAdmin, b.jeton, c.jeton]) await service.repondre(await connecter(j), 'mot');
    expect(notifier.destinataireRevele).toHaveBeenLastCalledWith(expect.anything(), expect.anything(), 3, 3);
    await expect(service.relancer(await connecter(jAdmin))).rejects.toThrow('Personne à relancer');
    await expect(service.relancer(await connecter(b.jeton))).rejects.toThrow(ForbiddenException);
    expect(admin).toBeDefined();
  });

  it('supprime une ancienne famille dont la date de fête est passée', async () => {
    await familleDeTrois();
    expect(await service.purger(new Date('2026-12-02T00:00:00Z'))).toBe(0);
    base.familles.forEach((f) => (f.dateEvenement = '2026-12-01'));
    expect(await service.purger(new Date('2026-12-02T00:00:00Z'))).toBe(1);
  });

  it('supprime les groupes une semaine après l’ouverture des cadeaux', async () => {
    await familleDeTrois();
    // Groupe sans date, créé le 1er décembre 2026 : supprimé une semaine après Noël 2026
    await service.creer({ nom: 'Collègues', evenement: 'Pot de fin d’année', prenom: 'Zoé' });
    // Groupe dont l'organisateur a avancé l'ouverture
    const { jeton } = await service.creer({ nom: 'Pressés', evenement: 'Repas', prenom: 'Léo' });
    base.familles.get((await connecter(jeton)).famille.id)!.ouvertureLe = new Date('2026-12-10T00:00:00Z');
    expect(await service.purger(new Date('2026-12-16T00:00:00Z'))).toBe(0);
    expect(await service.purger(new Date('2026-12-18T00:00:00Z'))).toBe(1);
    // Une semaine après Noël : les groupes ouverts à Noël partent à leur tour
    expect(await service.purger(new Date('2027-01-02T00:00:00Z'))).toBe(2);
    expect(base.membres.size).toBe(0);
  });
});

describe('FamillesController', () => {
  it('authentifie puis délègue chaque route au service', async () => {
    const membre = { id: 'm' } as Membre;
    const appels: string[] = [];
    const service = new Proxy(
      {},
      {
        get: (_c, nom: string) => async (...args: unknown[]) => {
          appels.push(nom);
          return nom === 'authentifier' ? (expect(args[0]).toBe('Bearer j'), membre) : nom;
        },
      },
    ) as unknown as FamillesService;
    const push = { clePublique: 'cle', abonner: vi.fn(), desabonner: vi.fn() } as unknown as PushService;
    const ctrl = new FamillesController(service, push);
    const auth = 'Bearer j';
    expect(await ctrl.creer({} as never)).toBe('creer');
    expect(await ctrl.moi(auth)).toBe('moi');
    await ctrl.preferences({} as never, auth);
    await ctrl.enigme({} as never, auth);
    expect(await ctrl.reponse({ reponse: 'x' }, auth)).toBe('repondre');
    expect(await ctrl.ajouter({} as never, auth)).toBe('ajouterMembre');
    await ctrl.retirer('id', auth);
    expect(await ctrl.etat(auth)).toBe('etat');
    await ctrl.tirage(auth);
    expect(await ctrl.infosInvitation('c')).toBe('infosInvitation');
    expect(await ctrl.rejoindre('c', { prenom: 'Z' })).toBe('rejoindre');
    expect(await ctrl.changerLienFamille(auth)).toBe('changerLienFamille');
    expect(await ctrl.nouveauLien('id', auth)).toBe('nouveauLien');
    await ctrl.contact({ email: 'a@b.fr' }, auth);
    await ctrl.slack({ webhook: null }, auth);
    expect(await ctrl.relancer(auth)).toBe('relancer');
    expect(ctrl.clePush()).toEqual({ cle: 'cle' });
    const abonnement = { endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: 'p', auth: 'a' } };
    await ctrl.abonner(abonnement, auth);
    await ctrl.desabonner({ endpoint: abonnement.endpoint }, auth);
    expect(push.abonner).toHaveBeenCalledWith(membre, abonnement);
    expect(push.desabonner).toHaveBeenCalledWith(membre, abonnement.endpoint);
    expect(appels.filter((a) => a !== 'authentifier')).toEqual([
      'creer', 'moi', 'majPreferences', 'majEnigme', 'repondre', 'ajouterMembre', 'retirerMembre', 'etat', 'tirage',
      'infosInvitation', 'rejoindre', 'changerLienFamille', 'nouveauLien', 'majContact', 'majSlack', 'relancer',
    ]);
  });
});
