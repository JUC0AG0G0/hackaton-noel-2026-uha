import { Injectable, Logger } from '@nestjs/common';

/** Seules les adresses de webhook entrant Slack sont acceptées (pas de requête vers n'importe quel serveur). */
export const WEBHOOK_SLACK = /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9_/-]{10,200}$/;

/** Messages dans le canal Slack d'un groupe, via son webhook entrant. */
@Injectable()
export class SlackService {
  private readonly logger = new Logger('Slack');

  async poster(webhook: string | null, texte: string): Promise<boolean> {
    if (!webhook || !WEBHOOK_SLACK.test(webhook)) return false;
    try {
      const reponse = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: texte }),
        signal: AbortSignal.timeout(5000),
      });
      if (!reponse.ok) this.logger.warn(`Slack a répondu ${reponse.status}`);
      return reponse.ok;
    } catch (erreur) {
      this.logger.warn(`Slack injoignable : ${erreur instanceof Error ? erreur.message : String(erreur)}`);
      return false;
    }
  }
}
