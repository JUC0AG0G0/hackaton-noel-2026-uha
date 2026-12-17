import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as webpush from 'web-push';
import type { Membre } from '../familles/membre.entity';
import { Abonnement } from './abonnement.entity';

export type AbonnementNavigateur = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Domaines des services de notification des navigateurs (Chrome, Firefox, Safari, Edge). */
const SERVICES_PUSH = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|mozilla\.com|mozaws\.net|push\.apple\.com|windows\.com|notify\.windows\.com)\//;

/** Notifications web (même site fermé), signées avec les clés VAPID. Désactivées sans clés. */
@Injectable()
export class PushService {
  private readonly logger = new Logger('Push');
  readonly clePublique: string | null;

  constructor(
    config: ConfigService,
    @InjectRepository(Abonnement) private readonly abonnements: Repository<Abonnement>,
  ) {
    const publique = config.get<string>('VAPID_PUBLIC_KEY');
    const privee = config.get<string>('VAPID_PRIVATE_KEY');
    this.clePublique = publique && privee ? publique : null;
    if (publique && privee) {
      webpush.setVapidDetails(config.get<string>('VAPID_SUBJECT', 'mailto:no-reply@localhost'), publique, privee);
    }
  }

  async abonner(membre: Membre, abonnement: AbonnementNavigateur): Promise<void> {
    if (!SERVICES_PUSH.test(abonnement.endpoint)) throw new BadRequestException('Service de notification inconnu');
    await this.abonnements.delete({ endpoint: abonnement.endpoint, membre: { id: membre.id } });
    await this.abonnements.save({ membre: { id: membre.id } as Membre, endpoint: abonnement.endpoint, ...abonnement.keys });
  }

  async desabonner(membre: Membre, endpoint: string): Promise<void> {
    await this.abonnements.delete({ endpoint, membre: { id: membre.id } });
  }

  /** Envoie la notification à tous les appareils du membre ; oublie ceux qui ont expiré. */
  async envoyer(membreId: string, contenu: { titre: string; texte: string; lien: string }): Promise<void> {
    if (!this.clePublique) return;
    const appareils = await this.abonnements.find({ where: { membre: { id: membreId } } });
    const charge = JSON.stringify(contenu);
    for (const appareil of appareils) {
      try {
        await webpush.sendNotification({ endpoint: appareil.endpoint, keys: { p256dh: appareil.p256dh, auth: appareil.auth } }, charge, { TTL: 86_400 });
      } catch (erreur) {
        const statut = (erreur as { statusCode?: number }).statusCode;
        if (statut === 404 || statut === 410) await this.abonnements.delete({ id: appareil.id });
        else this.logger.warn(`Notification non envoyée (${statut ?? 'réseau'})`);
      }
    }
  }
}
