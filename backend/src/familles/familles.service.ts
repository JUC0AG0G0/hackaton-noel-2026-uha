import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { In, IsNull, LessThan, Repository } from 'typeorm';
import { dateOuverture, noelSuivant } from '../cadeaux/ouverture';
import { aujourdhui } from '../common/dates';
import {
  erreurSaisie,
  normaliser,
  preparerEnigme,
  SEUIL_INDICE,
  verifierReponse,
  versPublique,
  type EnigmePublique,
} from '../enigmes/enigmes';
import { analyser, tirer, type Alea } from '../tirage/tirage';
import { AjouterMembreDto, CreerFamilleDto, EnigmeDto, PreferencesDto } from './familles.dto';
import { Famille } from './famille.entity';
import { INTERETS } from './interets';
import { CoffreJetons } from '../notifications/coffre-jetons';
import { NotificationsService } from '../notifications/notifications.service';
import { hacherJeton, jetonDepuisEntete, nouveauJeton } from './jetons';
import { Membre } from './membre.entity';

const normaliserPrenom = (prenom: string) => normaliser(prenom);

/** Le groupe est supprimé ce nombre de jours après l'ouverture des cadeaux (le temps de les revoir). */
export const JOURS_APRES_OUVERTURE = 7;

/** Nombre minimal de membres pour un tirage qui garde le secret. */
export const MEMBRES_MIN = 3;

const aleaCrypto: Alea = (max) => randomInt(max);

/** Jeton d'injection du hasard (remplacé seulement dans les tests). */
export const ALEA = Symbol('ALEA');

export type VueMoi = {
  membre: {
    id: string;
    prenom: string;
    estAdmin: boolean;
    interets: string[];
    refus: string[];
    enigme: (EnigmePublique & { indice: string | null }) | null;
    email: string | null;
  };
  famille: Pick<Famille, 'id' | 'nom' | 'evenement' | 'dateEvenement' | 'statut'> & { ouvertureLe: string };
  autres: { id: string; prenom: string }[];
  interetsPossibles: readonly string[];
  /** L'énigme de son père Noël (après le tirage), sans le nom de ce dernier. */
  enigmeAResoudre: (EnigmePublique & { indice: string | null; tentatives: number; resolue: boolean }) | null;
  /** À qui il offre : verrouillé tant que son destinataire n'a pas résolu son énigme. */
  destinataire: null | { verrouille: true } | { verrouille: false; prenom: string; interets: string[] };
};

export type InfosInvitation = Pick<Famille, 'nom' | 'evenement' | 'dateEvenement'> & { ouverte: boolean };

export type EtatFamille = {
  /** Code du lien commun à partager à toute la famille. */
  codeInvitation: string;
  /** Un canal Slack est branché (l'adresse du webhook n'est jamais renvoyée). */
  slackConnecte: boolean;
  membres: { id: string; prenom: string; estAdmin: boolean; pret: boolean; aDecouvert: boolean; joignable: boolean }[];
  sansPereNoel: string[];
  sansDestinataire: string[];
  peutTirer: boolean;
  raison: string | null;
};

@Injectable()
export class FamillesService {
  constructor(
    @InjectRepository(Famille) private readonly familles: Repository<Famille>,
    @InjectRepository(Membre) private readonly membres: Repository<Membre>,
    private readonly coffre: CoffreJetons,
    private readonly notifier: NotificationsService,
    @Optional() @Inject(ALEA) private readonly alea: Alea = aleaCrypto,
  ) {}

  async creer(dto: CreerFamilleDto): Promise<{ jeton: string; familleId: string }> {
    if (dto.dateEvenement && dto.dateEvenement < aujourdhui()) throw new BadRequestException('La date de la fête est déjà passée');
    const famille = await this.familles.save({
      nom: dto.nom.trim(),
      evenement: dto.evenement.trim(),
      dateEvenement: dto.dateEvenement ?? null,
      codeInvitation: nouveauJeton(),
      statut: 'inscriptions',
    });
    const jeton = await this.inscrire(famille as Famille, dto.prenom, true);
    return { jeton, familleId: famille.id };
  }

  /** Retrouve le membre à partir de l'en-tête Authorization. */
  async authentifier(entete: string | undefined): Promise<Membre> {
    const jeton = jetonDepuisEntete(entete);
    const membre = jeton
      ? await this.membres.findOne({ where: { jetonHash: hacherJeton(jeton) }, relations: { famille: true } })
      : null;
    if (!membre) throw new UnauthorizedException('Lien personnel invalide ou famille supprimée');
    return membre;
  }

  async ajouterMembre(admin: Membre, dto: AjouterMembreDto): Promise<{ id: string; prenom: string; jeton: string }> {
    this.exigerAdmin(admin);
    this.exigerInscriptions(admin);
    const jeton = await this.inscrire(admin.famille, dto.prenom, false);
    const membre = await this.membres.findOne({ where: { jetonHash: hacherJeton(jeton) } });
    await this.annoncerArrivee(admin.famille, membre!.prenom);
    return { id: membre!.id, prenom: membre!.prenom, jeton };
  }

  async retirerMembre(admin: Membre, id: string): Promise<void> {
    this.exigerAdmin(admin);
    this.exigerInscriptions(admin);
    if (id === admin.id) throw new BadRequestException("L'administrateur ne peut pas se retirer");
    const tous = await this.membresDe(admin.famille.id);
    if (!tous.some((m) => m.id === id)) throw new NotFoundException('Membre introuvable');
    await this.membres.delete({ id });
    const aNettoyer = tous.filter((m) => m.refus.includes(id));
    for (const m of aNettoyer) m.refus = m.refus.filter((r) => r !== id);
    if (aNettoyer.length) await this.membres.save(aNettoyer);
  }

  /** Ce que voit une personne qui ouvre le lien commun, avant de donner son prénom. */
  async infosInvitation(code: string): Promise<InfosInvitation> {
    const famille = await this.familleParCode(code);
    const { nom, evenement, dateEvenement } = famille;
    return { nom, evenement, dateEvenement, ouverte: famille.statut === 'inscriptions' };
  }

  /** Inscription par le lien commun : la personne donne son prénom et reçoit son lien personnel. */
  async rejoindre(code: string, prenom: string): Promise<{ jeton: string }> {
    const famille = await this.familleParCode(code);
    if (famille.statut !== 'inscriptions') throw new ConflictException('Le tirage a déjà eu lieu : les inscriptions sont fermées');
    const deja = (await this.membresDe(famille.id)).some((m) => normaliserPrenom(m.prenom) === normaliserPrenom(prenom));
    if (deja) throw new ConflictException(`Quelqu’un s’appelle déjà « ${prenom.trim()} » dans cette famille : ajoute une initiale`);
    const jeton = await this.inscrire(famille, prenom, false);
    await this.annoncerArrivee(famille, prenom.trim());
    return { jeton };
  }

  /** Change le lien commun (l'ancien ne fonctionne plus), par exemple s'il a trop circulé. */
  async changerLienFamille(admin: Membre): Promise<{ codeInvitation: string }> {
    this.exigerAdmin(admin);
    const codeInvitation = nouveauJeton();
    await this.familles.update({ id: admin.famille.id }, { codeInvitation });
    return { codeInvitation };
  }

  /** Nouveau lien pour un membre qui a perdu le sien (l'ancien ne fonctionne plus). Possible même après le tirage. */
  async nouveauLien(admin: Membre, id: string): Promise<{ prenom: string; jeton: string }> {
    this.exigerAdmin(admin);
    const membre = (await this.membresDe(admin.famille.id)).find((m) => m.id === id);
    if (!membre) throw new NotFoundException('Membre introuvable');
    const jeton = nouveauJeton();
    await this.membres.update({ id }, this.coffre.proteger(jeton));
    return { prenom: membre.prenom, jeton };
  }

  async moi(membre: Membre): Promise<VueMoi> {
    const tous = await this.membresDe(membre.famille.id);
    const pereNoel = tous.find((m) => m.destinataireId === membre.id);
    const destinataire = tous.find((m) => m.id === membre.destinataireId);
    const { id, nom, evenement, dateEvenement, statut } = membre.famille;
    return {
      membre: {
        id: membre.id,
        prenom: membre.prenom,
        estAdmin: membre.estAdmin,
        interets: membre.interets,
        refus: membre.refus,
        enigme: membre.enigme ? { ...versPublique(membre.enigme), indice: membre.enigme.indice } : null,
        email: membre.email,
      },
      famille: { id, nom, evenement, dateEvenement, statut, ouvertureLe: dateOuverture(membre.famille).toISOString() },
      autres: tous.filter((m) => m.id !== membre.id).map((m) => ({ id: m.id, prenom: m.prenom })),
      interetsPossibles: INTERETS,
      enigmeAResoudre: pereNoel?.enigme
        ? {
            ...versPublique(pereNoel.enigme),
            indice: membre.tentatives >= SEUIL_INDICE ? pereNoel.enigme.indice : null,
            tentatives: membre.tentatives,
            resolue: pereNoel.enigmeResolue,
          }
        : null,
      destinataire: this.vueDestinataire(membre, destinataire),
    };
  }

  async majPreferences(membre: Membre, dto: PreferencesDto): Promise<void> {
    this.exigerInscriptions(membre);
    const ids = new Set((await this.membresDe(membre.famille.id)).map((m) => m.id));
    const refus = [...new Set(dto.refus)];
    if (refus.some((r) => r === membre.id || !ids.has(r))) {
      throw new BadRequestException('Un refus ne vise pas un autre membre de la famille');
    }
    if (refus.length > 0 && refus.length >= ids.size - 1) {
      throw new BadRequestException('Tu dois pouvoir offrir à au moins une personne du groupe');
    }
    await this.membres.update({ id: membre.id }, { refus, interets: [...new Set(dto.interets)] });
  }

  async majEnigme(membre: Membre, dto: EnigmeDto): Promise<void> {
    this.exigerInscriptions(membre);
    const erreur = erreurSaisie(dto);
    if (erreur) throw new BadRequestException(erreur);
    await this.membres.update({ id: membre.id }, { enigme: preparerEnigme(dto, this.alea) });
  }

  async repondre(membre: Membre, reponse: string): Promise<{ correct: boolean; tentatives: number; indice: string | null }> {
    const pereNoel = (await this.membresDe(membre.famille.id)).find((m) => m.destinataireId === membre.id);
    if (!pereNoel?.enigme) throw new ConflictException("Le tirage n'a pas encore eu lieu");
    if (pereNoel.enigmeResolue) return { correct: true, tentatives: membre.tentatives, indice: null };
    if (verifierReponse(reponse, pereNoel.enigme)) {
      await this.membres.update({ id: pereNoel.id }, { enigmeResolue: true });
      const tous = await this.membresDe(membre.famille.id);
      const trouves = tous.filter((m) => m.enigmeResolue || m.id === pereNoel.id).length;
      await this.notifier.destinataireRevele(pereNoel, membre.famille, trouves, tous.length);
      return { correct: true, tentatives: membre.tentatives, indice: null };
    }
    const tentatives = membre.tentatives + 1;
    await this.membres.update({ id: membre.id }, { tentatives });
    return { correct: false, tentatives, indice: tentatives >= SEUIL_INDICE ? pereNoel.enigme.indice : null };
  }

  async etat(admin: Membre): Promise<EtatFamille> {
    this.exigerAdmin(admin);
    const tous = await this.membresDe(admin.famille.id);
    const prenom = (id: string) => tous.find((m) => m.id === id)!.prenom;
    const analyse = analyser(tous.map((m) => m.id), this.refusDe(tous));
    const raison = this.raisonDeBlocage(admin, tous, analyse.sansPereNoel.length + analyse.sansDestinataire.length);
    // Familles créées avant l'ajout du lien commun : il est créé à la première consultation
    const codeInvitation = admin.famille.codeInvitation ?? (await this.changerLienFamille(admin)).codeInvitation;
    return {
      codeInvitation,
      slackConnecte: !!admin.famille.slackWebhook,
      membres: tous.map((m) => ({
        id: m.id,
        prenom: m.prenom,
        estAdmin: m.estAdmin,
        pret: m.enigme !== null,
        aDecouvert: m.enigmeResolue,
        joignable: !!m.email,
      })),
      sansPereNoel: analyse.sansPereNoel.map(prenom),
      sansDestinataire: analyse.sansDestinataire.map(prenom),
      peutTirer: raison === null,
      raison,
    };
  }

  async tirage(admin: Membre): Promise<void> {
    const etat = await this.etat(admin);
    if (etat.raison) throw new ConflictException(etat.raison);
    const tous = await this.membresDe(admin.famille.id);
    const repartition = tirer(tous.map((m) => m.id), this.refusDe(tous), this.alea);
    if (!repartition) throw new ConflictException('Aucune répartition ne respecte tous les refus : assouplissez-en quelques-uns');
    for (const m of tous) m.destinataireId = repartition.get(m.id)!;
    await this.membres.save(tous);
    await this.familles.update({ id: admin.famille.id }, { statut: 'tiree' });
    await this.notifier.tirage(admin.famille, tous);
  }

  /** E-mail facultatif : à l'enregistrement, il reçoit son lien personnel pour revenir sans rien ressaisir. */
  async majContact(membre: Membre, email: string | null): Promise<void> {
    const propre = email?.trim().toLowerCase() || null;
    await this.membres.update({ id: membre.id }, { email: propre });
    if (propre && propre !== membre.email) await this.notifier.bienvenue({ ...membre, email: propre }, membre.famille);
  }

  /** Branche (ou débranche) le canal Slack du groupe ; un message de test vérifie le webhook. */
  async majSlack(admin: Membre, webhook: string | null): Promise<void> {
    this.exigerAdmin(admin);
    if (webhook && !(await this.notifier.connecterSlack(admin.famille, webhook))) {
      throw new BadRequestException('Slack refuse ce webhook : vérifie l’adresse copiée');
    }
    await this.familles.update({ id: admin.famille.id }, { slackWebhook: webhook || null });
  }

  /** Relance ceux qui font attendre le groupe : énigme pas écrite, ou énigme de leur père Noël pas résolue. */
  async relancer(admin: Membre): Promise<{ relances: number }> {
    this.exigerAdmin(admin);
    const tous = await this.membresDe(admin.famille.id);
    const avantTirage = admin.famille.statut === 'inscriptions';
    const enAttente = avantTirage
      ? tous.filter((m) => !m.enigme)
      : tous.filter((m) => tous.some((p) => p.destinataireId === m.id && !p.enigmeResolue));
    if (!enAttente.length) throw new BadRequestException('Personne à relancer : tout le monde est à jour 🎉');
    await this.notifier.relance(admin.famille, enAttente, avantTirage);
    return { relances: enAttente.length };
  }

  /**
   * Supprime les groupes une semaine après l'ouverture des cadeaux (Noël, ou l'heure choisie par
   * l'organisateur), et ceux des anciennes versions qui avaient une date de fête passée.
   * Les membres et leurs cadeaux partent en cascade.
   */
  async purger(maintenant = new Date()): Promise<number> {
    const limite = new Date(maintenant.getTime() - JOURS_APRES_OUVERTURE * 86_400_000);
    const anciennes = await this.familles.delete({ dateEvenement: LessThan(aujourdhui(maintenant)) });
    const avancees = await this.familles.delete({ ouvertureLe: LessThan(limite) });
    const aNoel = (await this.familles.find({ where: { ouvertureLe: IsNull(), creeLe: LessThan(limite) } }))
      .filter((f) => noelSuivant(f.creeLe) < limite)
      .map((f) => f.id);
    const noel = aNoel.length ? await this.familles.delete({ id: In(aNoel) }) : { affected: 0 };
    return (anciennes.affected ?? 0) + (avancees.affected ?? 0) + (noel.affected ?? 0);
  }

  private async inscrire(famille: Famille, prenom: string, estAdmin: boolean): Promise<string> {
    const jeton = nouveauJeton();
    await this.membres.save({
      famille,
      prenom: prenom.trim(),
      estAdmin,
      ...this.coffre.proteger(jeton),
      email: null,
      interets: [],
      refus: [],
      enigme: null,
      destinataireId: null,
      enigmeResolue: false,
      tentatives: 0,
    });
    return jeton;
  }

  private async annoncerArrivee(famille: Famille, prenom: string): Promise<void> {
    const total = (await this.membresDe(famille.id)).length;
    await this.notifier.arrivee(famille, prenom, total);
  }

  private async familleParCode(code: string): Promise<Famille> {
    const famille = await this.familles.findOne({ where: { codeInvitation: code } });
    if (!famille) throw new NotFoundException('Ce lien d’invitation n’existe pas ou a été changé');
    return famille;
  }

  private membresDe(familleId: string): Promise<Membre[]> {
    return this.membres.find({ where: { famille: { id: familleId } }, order: { prenom: 'ASC' } });
  }

  private refusDe(tous: Membre[]) {
    return new Map(tous.map((m) => [m.id, new Set(m.refus)]));
  }

  private vueDestinataire(membre: Membre, destinataire?: Membre): VueMoi['destinataire'] {
    if (!destinataire) return null;
    if (!membre.enigmeResolue) return { verrouille: true };
    return { verrouille: false, prenom: destinataire.prenom, interets: destinataire.interets };
  }

  private raisonDeBlocage(admin: Membre, tous: Membre[], bloques: number): string | null {
    if (admin.famille.statut !== 'inscriptions') return 'Le tirage a déjà eu lieu';
    if (tous.length < MEMBRES_MIN) return `Il faut au moins ${MEMBRES_MIN} membres`;
    const enRetard = tous.filter((m) => !m.enigme).map((m) => m.prenom);
    if (enRetard.length) return `Énigme manquante : ${enRetard.join(', ')}`;
    if (bloques) return 'Certains refus rendent le tirage impossible';
    return null;
  }

  private exigerAdmin(membre: Membre): void {
    if (!membre.estAdmin) throw new ForbiddenException("Réservé à l'administrateur de la famille");
  }

  private exigerInscriptions(membre: Membre): void {
    if (membre.famille.statut !== 'inscriptions') throw new ConflictException('Le tirage a déjà eu lieu : plus de modification possible');
  }
}
