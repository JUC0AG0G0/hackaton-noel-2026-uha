import { Injectable } from '@nestjs/common';
import type { Famille } from '../familles/famille.entity';
import type { Membre } from '../familles/membre.entity';
import { CoffreJetons } from './coffre-jetons';
import { CourrielService } from './courriel.service';
import { annonces, courrielHtml, courrielTexte, messages, type Message } from './messages';
import { PushService } from './push.service';
import { SlackService } from './slack.service';

type Destinataire = Pick<Membre, 'id' | 'prenom' | 'email' | 'jetonChiffre'>;

/**
 * Prévient les participants de l'avancement : e-mail et notification web avec leur lien
 * personnel, annonce publique dans le canal Slack du groupe. Ne bloque jamais l'action
 * en cours : chaque canal gère ses propres erreurs.
 */
@Injectable()
export class NotificationsService {
  constructor(
    private readonly coffre: CoffreJetons,
    private readonly courriel: CourrielService,
    private readonly push: PushService,
    private readonly slack: SlackService,
  ) {}

  async bienvenue(membre: Destinataire, famille: Famille): Promise<void> {
    await this.personnel(membre, messages.bienvenue(membre.prenom, famille.nom), { push: false });
  }

  async arrivee(famille: Famille, prenom: string, total: number): Promise<void> {
    await this.slack.poster(famille.slackWebhook, annonces.arrivee(prenom, famille.nom, total));
  }

  async tirage(famille: Famille, membres: Destinataire[]): Promise<void> {
    await this.slack.poster(famille.slackWebhook, annonces.tirage(famille.nom, membres.length));
    await Promise.all(membres.map((m) => this.personnel(m, messages.tirage(m.prenom, famille.nom))));
  }

  async destinataireRevele(pereNoel: Destinataire, famille: Famille, trouves: number, total: number): Promise<void> {
    await this.personnel(pereNoel, messages.destinataireRevele(pereNoel.prenom, famille.nom));
    await this.slack.poster(famille.slackWebhook, annonces.progression(famille.nom, trouves, total));
  }

  async relance(famille: Famille, enAttente: Destinataire[], avantTirage: boolean): Promise<void> {
    const message = avantTirage ? messages.relanceEnigme : messages.relanceResolution;
    await Promise.all(enAttente.map((m) => this.personnel(m, message(m.prenom, famille.nom))));
    await this.slack.poster(famille.slackWebhook, annonces.relance(famille.nom, enAttente.map((m) => m.prenom), avantTirage));
  }

  async cadeauDepose(destinataire: Destinataire, famille: Famille, ouverture: Date): Promise<void> {
    const quand = `le ${ouverture.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' })}`;
    await this.personnel(destinataire, messages.cadeauDepose(destinataire.prenom, famille.nom, quand));
  }

  async cadeauxOuverts(famille: Famille, destinataires: Destinataire[]): Promise<void> {
    await Promise.all(destinataires.map((m) => this.personnel(m, messages.cadeauxOuverts(m.prenom, famille.nom), { push: true, suite: 'deballage' })));
    await this.slack.poster(famille.slackWebhook, annonces.ouverture(famille.nom));
  }

  /** Teste le webhook en postant un message de bienvenue dans le canal. */
  connecterSlack(famille: Famille, webhook: string): Promise<boolean> {
    return this.slack.poster(webhook, annonces.connexion(famille.nom));
  }

  private async personnel(membre: Destinataire, message: Message, options: { push: boolean; suite?: string } = { push: true }): Promise<void> {
    const lien = this.coffre.lienPersonnel(membre.jetonChiffre, options.suite);
    if (membre.email) await this.courriel.envoyer(membre.email, message.sujet, courrielTexte(message, lien), courrielHtml(message, lien));
    if (options.push) await this.push.envoyer(membre.id, { titre: message.sujet, texte: message.texte, lien });
  }
}
