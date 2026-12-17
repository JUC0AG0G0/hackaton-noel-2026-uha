import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { hacherJeton } from '../familles/jetons';

/**
 * Garde les liens personnels de façon à pouvoir les renvoyer par e-mail ou notification :
 * l'empreinte sert à reconnaître le membre, la copie chiffrée (AES-256-GCM, clé APP_SECRET)
 * sert seulement à reconstruire son lien. Sans APP_SECRET, les messages pointent vers /espace.
 */
@Injectable()
export class CoffreJetons {
  private readonly logger = new Logger('Liens');
  private readonly cle: Buffer | null;
  readonly site: string;

  constructor(config: ConfigService) {
    const secret = config.get<string>('APP_SECRET');
    this.cle = secret ? createHash('sha256').update(secret).digest() : null;
    this.site = (config.get<string>('SITE_URL') ?? '').replace(/\/$/, '');
  }

  /** Ce qu'on stocke pour un nouveau jeton. */
  proteger(jeton: string): { jetonHash: string; jetonChiffre: string | null } {
    return { jetonHash: hacherJeton(jeton), jetonChiffre: this.chiffrer(jeton) };
  }

  /** Lien qui ouvre directement l'espace du membre, sans rien ressaisir. */
  lienPersonnel(jetonChiffre: string | null, suite?: string): string {
    const jeton = jetonChiffre ? this.dechiffrer(jetonChiffre) : null;
    if (!jeton) return `${this.site}/${suite ?? 'espace'}`;
    return `${this.site}/rejoindre/${jeton}${suite ? `?vers=${suite}` : ''}`;
  }

  private chiffrer(texte: string): string | null {
    if (!this.cle) return null;
    const iv = randomBytes(12);
    const chiffreur = createCipheriv('aes-256-gcm', this.cle, iv);
    const donnees = Buffer.concat([chiffreur.update(texte, 'utf8'), chiffreur.final()]);
    return Buffer.concat([iv, chiffreur.getAuthTag(), donnees]).toString('base64url');
  }

  private dechiffrer(paquet: string): string | null {
    if (!this.cle) return null;
    try {
      const brut = Buffer.from(paquet, 'base64url');
      const dechiffreur = createDecipheriv('aes-256-gcm', this.cle, brut.subarray(0, 12));
      dechiffreur.setAuthTag(brut.subarray(12, 28));
      return Buffer.concat([dechiffreur.update(brut.subarray(28)), dechiffreur.final()]).toString('utf8');
    } catch {
      this.logger.warn('Lien personnel illisible (APP_SECRET a changé ?) : renvoi vers /espace');
      return null;
    }
  }
}
