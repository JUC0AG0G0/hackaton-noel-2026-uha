import { Injectable } from '@nestjs/common';
import type { Famille } from '../familles/famille.entity';
import type { Membre } from '../familles/membre.entity';
import { CoffreJetons } from './coffre-jetons';
import { CourrielService } from './courriel.service';
import { courrielHtml, courrielTexte, messages, type Message } from './messages';
import { PushService } from './push.service';

type Destinataire = Pick<Membre, 'id' | 'prenom' | 'email' | 'jetonChiffre'>;

/**
 * Prévient les participants de l'avancement : e-mail et notification web avec leur lien
 * personnel. Ne bloque jamais l'action en cours : chaque canal gère ses propres erreurs.
 */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly coffre: CoffreJetons,
    private readonly courriel: CourrielService,
    private readonly push: PushService,
  ) {}

  async bienvenue(membre: Destinataire, famille: Famille): Promise<void> {
    await this.personnel(membre, messages.bienvenue(membre.prenom, famille.nom), { push: false });
  }

  async tirage(famille: Famille, membres: Destinataire[]): Promise<void> {
    await Promise.all(membres.map((m) => this.personnel(m, messages.tirage(m.prenom, famille.nom))));
  }

  async destinataireRevele(pereNoel: Destinataire, famille: Famille): Promise<void> {
    await this.personnel(pereNoel, messages.destinataireRevele(pereNoel.prenom, famille.nom));
  }

  async relance(famille: Famille, enAttente: Destinataire[], avantTirage: boolean): Promise<void> {
    const message = avantTirage ? messages.relanceEnigme : messages.relanceResolution;
    await Promise.all(enAttente.map((m) => this.personnel(m, message(m.prenom, famille.nom))));
  }

  async cadeauDepose(destinataire: Destinataire, famille: Famille, ouverture: Date): Promise<void> {
    const quand = `le ${ouverture.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' })}`;
    await this.personnel(destinataire, messages.cadeauDepose(destinataire.prenom, famille.nom, quand));
  }

  async cadeauxOuverts(famille: Famille, destinataires: Destinataire[]): Promise<void> {
    await Promise.all(destinataires.map((m) => this.personnel(m, messages.cadeauxOuverts(m.prenom, famille.nom), { push: true, suite: 'deballage' })));
  }

  private async personnel(membre: Destinataire, message: Message, options: { push: boolean; suite?: string } = { push: true }): Promise<void> {
    const lien = this.coffre.lienPersonnel(membre.jetonChiffre, options.suite);
    if (membre.email) await this.courriel.envoyer(membre.email, message.sujet, courrielTexte(message, lien), courrielHtml(message, lien));
    if (options.push) await this.push.envoyer(membre.id, { titre: message.sujet, texte: message.texte, lien });
  }
}
