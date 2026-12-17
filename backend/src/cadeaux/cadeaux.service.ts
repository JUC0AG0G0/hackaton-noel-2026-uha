import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import type { Readable } from 'stream';
import { IsNull, LessThanOrEqual, Not, Repository } from 'typeorm';
import { Famille } from '../familles/famille.entity';
import { Membre } from '../familles/membre.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Cadeau, type TypeCadeau } from './cadeau.entity';
import { dateOuverture, estOuvert } from './ouverture';
import { StockageService } from './stockage.service';

/** Formats acceptés : images et vidéos lues par tous les navigateurs. */
export const FORMATS: Record<string, TypeCadeau> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/gif': 'image',
  'image/webp': 'image',
  'video/mp4': 'video',
  'video/webm': 'video',
  'video/quicktime': 'video',
};
export const TAILLE_MAX_OCTETS = 50 * 1024 * 1024;

export type FichierRecu = { buffer: Buffer; mimetype: string; size: number; originalname: string };

export type VueCadeaux = {
  ouvertureLe: string;
  /** Ce que le père Noël a déposé pour son destinataire. */
  envoye: { type: TypeCadeau; message: string; nom: string | null; ouvert: boolean } | null;
  /** Ce qui attend le membre : le contenu n'est jamais décrit avant l'ouverture, ni l'expéditeur. */
  recu: { disponible: boolean; ouvert: boolean; enigmeResolue: boolean } | null;
};

@Injectable()
export class CadeauxService {
  constructor(
    @InjectRepository(Cadeau) private readonly cadeaux: Repository<Cadeau>,
    @InjectRepository(Membre) private readonly membres: Repository<Membre>,
    @InjectRepository(Famille) private readonly familles: Repository<Famille>,
    private readonly stockage: StockageService,
    private readonly notifier: NotificationsService,
  ) {}

  async vue(membre: Membre, maintenant = new Date()): Promise<VueCadeaux> {
    const envoye = await this.cadeaux.findOne({ where: { pereNoel: { id: membre.id } } });
    const recu = await this.cadeaux.findOne({ where: { destinataireId: membre.id }, relations: { pereNoel: true } });
    return {
      ouvertureLe: dateOuverture(membre.famille, maintenant).toISOString(),
      envoye: envoye ? { type: envoye.type, message: envoye.message, nom: envoye.lien, ouvert: envoye.ouvert } : null,
      recu: recu ? { disponible: estOuvert(membre.famille, maintenant), ouvert: recu.ouvert, enigmeResolue: recu.pereNoel.enigmeResolue } : null,
    };
  }

  /** Le père Noël dépose (ou remplace) son cadeau : un lien, ou une image ou vidéo envoyée au stockage. */
  async deposer(membre: Membre, entree: { lien?: string; message?: string }, fichier?: FichierRecu): Promise<void> {
    if (!membre.destinataireId) throw new ForbiddenException("Le tirage n'a pas encore eu lieu");
    if (estOuvert(membre.famille)) throw new ConflictException('Les cadeaux sont déjà ouverts : trop tard pour changer !');
    const message = (entree.message ?? '').trim().slice(0, 500);
    const nouveau = fichier ? await this.enregistrerFichier(membre, fichier) : { type: 'lien' as const, lien: this.lienValide(entree.lien), cle: null, typeMime: null };

    const ancien = await this.cadeaux.findOne({ where: { pereNoel: { id: membre.id } } });
    if (ancien?.cle) await this.stockage.supprimer(ancien.cle);
    if (ancien) await this.cadeaux.delete({ id: ancien.id });
    await this.cadeaux.save({ pereNoel: { id: membre.id } as Membre, destinataireId: membre.destinataireId, message, ouvert: false, ...nouveau });

    if (!ancien) {
      const destinataire = await this.membres.findOne({ where: { id: membre.destinataireId } });
      if (destinataire) await this.notifier.cadeauDepose(destinataire, membre.famille, dateOuverture(membre.famille));
    }
  }

  async retirer(membre: Membre): Promise<void> {
    const cadeau = await this.cadeaux.findOne({ where: { pereNoel: { id: membre.id } } });
    if (!cadeau) throw new NotFoundException('Aucun cadeau déposé');
    if (cadeau.cle) await this.stockage.supprimer(cadeau.cle);
    await this.cadeaux.delete({ id: cadeau.id });
  }

  /** Déballage : seulement à partir de l'heure d'ouverture, sans jamais dire qui l'a offert. */
  async ouvrir(membre: Membre): Promise<{ type: TypeCadeau; message: string; lien: string | null; typeMime: string | null }> {
    const cadeau = await this.cadeauRecu(membre);
    if (!cadeau.ouvert) await this.cadeaux.update({ id: cadeau.id }, { ouvert: true });
    return { type: cadeau.type, message: cadeau.message, lien: cadeau.type === 'lien' ? cadeau.lien : null, typeMime: cadeau.typeMime };
  }

  async fichier(membre: Membre): Promise<{ flux: Readable; typeMime: string }> {
    const cadeau = await this.cadeauRecu(membre);
    if (!cadeau.cle) throw new NotFoundException('Ce cadeau est un lien, pas un fichier');
    return { flux: await this.stockage.lire(cadeau.cle), typeMime: cadeau.typeMime ?? 'application/octet-stream' };
  }

  /** L'organisateur peut avancer (ou repousser) l'heure d'ouverture ; null revient à Noël. */
  async majOuverture(admin: Membre, ouvertureLe: string | null): Promise<void> {
    if (!admin.estAdmin) throw new ForbiddenException("Réservé à l'administrateur de la famille");
    await this.familles.update({ id: admin.famille.id }, { ouvertureLe: ouvertureLe ? new Date(ouvertureLe) : null, ouvertureNotifiee: false });
  }

  /** Appelé chaque minute : prévient les destinataires dès que leur cadeau peut être déballé. */
  async notifierOuvertures(maintenant = new Date()): Promise<number> {
    const candidates = await this.familles.find({
      where: [
        { statut: 'tiree', ouvertureNotifiee: false, ouvertureLe: LessThanOrEqual(maintenant) },
        { statut: 'tiree', ouvertureNotifiee: false, ouvertureLe: IsNull() },
      ],
    });
    let notifiees = 0;
    for (const famille of candidates.filter((f) => estOuvert(f, maintenant))) {
      const membres = await this.membres.find({ where: { famille: { id: famille.id }, destinataireId: Not(IsNull()) } });
      const ids = new Set((await this.cadeaux.find({ where: { pereNoel: { famille: { id: famille.id } } } })).map((c) => c.destinataireId));
      await this.notifier.cadeauxOuverts(famille, membres.filter((m) => ids.has(m.id)));
      await this.familles.update({ id: famille.id }, { ouvertureNotifiee: true });
      notifiees++;
    }
    return notifiees;
  }

  private async cadeauRecu(membre: Membre): Promise<Cadeau> {
    const cadeau = await this.cadeaux.findOne({ where: { destinataireId: membre.id }, relations: { pereNoel: true } });
    if (!cadeau) throw new NotFoundException('Pas encore de cadeau sous le sapin');
    if (!estOuvert(membre.famille)) throw new ForbiddenException('Patience ! Ce cadeau ne s’ouvre pas encore');
    if (!cadeau.pereNoel.enigmeResolue) throw new ForbiddenException('Résous d’abord l’énigme de ton père Noël pour ouvrir ton cadeau');
    return cadeau;
  }

  private lienValide(lien?: string): string {
    const propre = (lien ?? '').trim();
    try {
      const url = new URL(propre);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
    } catch {
      // adresse illisible
    }
    throw new BadRequestException('Donne un lien qui commence par https://, ou envoie une image ou une vidéo');
  }

  private async enregistrerFichier(membre: Membre, fichier: FichierRecu) {
    const type = FORMATS[fichier.mimetype];
    if (!type) throw new BadRequestException('Format accepté : image (JPEG, PNG, GIF, WebP) ou vidéo (MP4, WebM, MOV)');
    if (fichier.size > TAILLE_MAX_OCTETS) throw new BadRequestException('Fichier trop lourd : 50 Mo au maximum');
    const cle = `${membre.famille.id}/${randomUUID()}`;
    await this.stockage.deposer(cle, fichier.buffer, fichier.mimetype);
    return { type, lien: fichier.originalname.slice(0, 200), cle, typeMime: fichier.mimetype };
  }
}
