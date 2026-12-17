import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';

/** Envoi des e-mails par SMTP (Brevo, serveur du VPS, Mailpit en dev…). Désactivé sans SMTP_HOST. */
@Injectable()
export class CourrielService {
  private readonly logger = new Logger('Courriel');
  private readonly transport: Transporter | null;
  private readonly expediteur: string;

  constructor(config: ConfigService) {
    const hote = config.get<string>('SMTP_HOST');
    const port = Number(config.get('SMTP_PORT', 587));
    const utilisateur = config.get<string>('SMTP_USER');
    // Un secret vide compte comme absent
    this.expediteur = config.get<string>('MAIL_FROM') || 'Lutin Codé <no-reply@localhost>';
    this.transport = hote
      ? createTransport({
          host: hote,
          port,
          secure: port === 465,
          auth: utilisateur ? { user: utilisateur, pass: config.get<string>('SMTP_PASS', '') } : undefined,
        })
      : null;
  }

  get actif(): boolean {
    return this.transport !== null;
  }

  async envoyer(a: string, sujet: string, texte: string, html: string): Promise<void> {
    if (!this.transport) return;
    try {
      await this.transport.sendMail({ from: this.expediteur, to: a, subject: sujet, text: texte, html });
    } catch (erreur) {
      this.logger.error(`Envoi impossible à ${a} depuis « ${this.expediteur} »`, erreur instanceof Error ? erreur.message : String(erreur));
    }
  }
}
