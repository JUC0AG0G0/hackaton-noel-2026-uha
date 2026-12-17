import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, timingSafeEqual } from 'crypto';
import { Repository } from 'typeorm';
import { dateOuverture } from '../cadeaux/ouverture';
import { aujourdhui } from '../common/dates';
import { Famille } from '../familles/famille.entity';
import { jetonDepuisEntete, nouveauJeton } from '../familles/jetons';
import { Membre } from '../familles/membre.entity';
import { CoffreJetons } from '../notifications/coffre-jetons';

export type FamilleAdmin = {
  id: string;
  nom: string;
  evenement: string;
  dateEvenement: string | null;
  /** Ouverture des cadeaux (ISO) : Noël, ou l'heure choisie par l'organisateur. */
  ouvertureLe: string;
  statut: Famille['statut'];
  creeLe: Date;
  /** Jamais de destinataire ni d'énigme : même l'administration ne peut pas tricher. */
  membres: { id: string; prenom: string; estAdmin: boolean; pret: boolean; aDecouvert: boolean }[];
};

const empreinte = (texte: string) => createHash('sha256').update(texte).digest();

/** Administration de toutes les familles, réservée au détenteur de ADMIN_TOKEN. */
@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Famille) private readonly familles: Repository<Famille>,
    @InjectRepository(Membre) private readonly membres: Repository<Membre>,
    private readonly config: ConfigService,
    private readonly coffre: CoffreJetons,
  ) {}

  verifier(entete: string | undefined): void {
    const attendu = this.config.get<string>('ADMIN_TOKEN');
    if (!attendu) throw new ServiceUnavailableException('Administration désactivée : définis la variable ADMIN_TOKEN');
    const jeton = jetonDepuisEntete(entete);
    if (!jeton || !timingSafeEqual(empreinte(jeton), empreinte(attendu))) {
      throw new UnauthorizedException("Jeton d'administration invalide");
    }
  }

  async lister(): Promise<FamilleAdmin[]> {
    const familles = await this.familles.find({ relations: { membres: true }, order: { dateEvenement: 'ASC', nom: 'ASC' } });
    return familles.map((f) => ({
      id: f.id,
      nom: f.nom,
      evenement: f.evenement,
      dateEvenement: f.dateEvenement,
      ouvertureLe: dateOuverture(f).toISOString(),
      statut: f.statut,
      creeLe: f.creeLe,
      membres: [...f.membres]
        .sort((a, b) => a.prenom.localeCompare(b.prenom))
        .map((m) => ({ id: m.id, prenom: m.prenom, estAdmin: m.estAdmin, pret: m.enigme !== null, aDecouvert: m.enigmeResolue })),
    }));
  }

  async supprimer(id: string): Promise<void> {
    const resultat = await this.familles.delete({ id });
    if (!resultat.affected) throw new NotFoundException('Famille introuvable');
  }

  /**
   * Prépare l'édition suivante : même groupe, mêmes membres, intérêts et refus, ouverture le Noël
   * suivant (ou au jour donné) ; énigmes et tirage repartent de zéro, avec de nouveaux liens.
   */
  async reconduire(id: string, dateEvenement?: string): Promise<{ familleId: string; liens: { prenom: string; estAdmin: boolean; jeton: string }[] }> {
    if (dateEvenement && dateEvenement < aujourdhui()) throw new BadRequestException('La nouvelle date est déjà passée');
    const source = await this.familles.findOne({ where: { id }, relations: { membres: true } });
    if (!source) throw new NotFoundException('Famille introuvable');

    const famille = await this.familles.save({
      nom: source.nom,
      evenement: source.evenement,
      dateEvenement: null,
      ouvertureLe: dateEvenement ? new Date(`${dateEvenement}T00:00:00+01:00`) : null,
      statut: 'inscriptions',
    });
    const liens: { prenom: string; estAdmin: boolean; jeton: string }[] = [];
    const correspondance = new Map<string, string>();
    for (const ancien of source.membres) {
      const jeton = nouveauJeton();
      const nouveau = await this.membres.save({
        famille: famille as Famille,
        prenom: ancien.prenom,
        estAdmin: ancien.estAdmin,
        ...this.coffre.proteger(jeton),
        email: ancien.email,
        interets: ancien.interets,
        refus: [],
        enigme: null,
        destinataireId: null,
        enigmeResolue: false,
        tentatives: 0,
      });
      correspondance.set(ancien.id, nouveau.id);
      liens.push({ prenom: ancien.prenom, estAdmin: ancien.estAdmin, jeton });
    }
    // Les refus de l'an dernier suivent les nouveaux identifiants
    for (const ancien of source.membres) {
      const refus = ancien.refus.map((r) => correspondance.get(r)).filter((r): r is string => !!r);
      if (refus.length) await this.membres.update({ id: correspondance.get(ancien.id)! }, { refus });
    }
    return { familleId: famille.id, liens: liens.sort((a, b) => a.prenom.localeCompare(b.prenom)) };
  }
}
