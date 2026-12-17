import { CreateBucketCommand, DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createReadStream } from 'fs';
import { mkdir, rm, writeFile } from 'fs/promises';
import { dirname, resolve, sep } from 'path';
import type { Readable } from 'stream';

/**
 * Stockage privé des images et vidéos offertes (tout passe par l'API) : un S3 ou un stockage
 * compatible (RustFS en dev) s'il est configuré, sinon un dossier du serveur (volume Docker en prod).
 */
@Injectable()
export class StockageService implements OnModuleInit {
  private readonly logger = new Logger('Stockage');
  private readonly client: S3Client | null;
  private readonly compartiment: string;
  private readonly dossier: string;

  constructor(config: ConfigService) {
    const adresse = config.get<string>('S3_ENDPOINT');
    const cle = config.get<string>('S3_ACCESS_KEY');
    this.compartiment = config.get<string>('S3_BUCKET', 'cadeaux');
    this.dossier = resolve(config.get<string>('STOCKAGE_DOSSIER') || 'stockage');
    this.client =
      adresse && cle
        ? new S3Client({
            endpoint: adresse,
            region: config.get<string>('S3_REGION', 'us-east-1'),
            forcePathStyle: true,
            credentials: { accessKeyId: cle, secretAccessKey: config.get<string>('S3_SECRET_KEY', '') },
          })
        : null;
  }

  /** « s3 » ou « disque », pour les journaux et les tests. */
  get mode(): 's3' | 'disque' {
    return this.client ? 's3' : 'disque';
  }

  /** Crée le compartiment (ou le dossier) au démarrage s'il n'existe pas encore. */
  async onModuleInit(): Promise<void> {
    if (!this.client) {
      await mkdir(this.dossier, { recursive: true }).catch((erreur: unknown) =>
        this.logger.error(`Dossier de stockage inutilisable : ${this.dossier}`, erreur instanceof Error ? erreur.message : String(erreur)),
      );
      return;
    }
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.compartiment }));
    } catch {
      try {
        await this.client.send(new CreateBucketCommand({ Bucket: this.compartiment }));
        this.logger.log(`Compartiment « ${this.compartiment} » créé`);
      } catch (erreur) {
        this.logger.error('Stockage injoignable', erreur instanceof Error ? erreur.message : String(erreur));
      }
    }
  }

  async deposer(cle: string, contenu: Buffer, typeMime: string): Promise<void> {
    if (!this.client) {
      const chemin = this.chemin(cle);
      await mkdir(dirname(chemin), { recursive: true });
      await writeFile(chemin, contenu);
      return;
    }
    await this.client.send(new PutObjectCommand({ Bucket: this.compartiment, Key: cle, Body: contenu, ContentType: typeMime }));
  }

  async lire(cle: string): Promise<Readable> {
    if (!this.client) return createReadStream(this.chemin(cle));
    const objet = await this.client.send(new GetObjectCommand({ Bucket: this.compartiment, Key: cle }));
    return objet.Body as Readable;
  }

  async supprimer(cle: string): Promise<void> {
    try {
      if (this.client) await this.client.send(new DeleteObjectCommand({ Bucket: this.compartiment, Key: cle }));
      else await rm(this.chemin(cle), { force: true });
    } catch (erreur) {
      this.logger.warn(`Suppression impossible de ${cle} : ${erreur instanceof Error ? erreur.message : String(erreur)}`);
    }
  }

  /** Chemin du fichier sur le disque, sans jamais sortir du dossier de stockage. */
  private chemin(cle: string): string {
    const chemin = resolve(this.dossier, cle);
    if (!chemin.startsWith(this.dossier + sep)) throw new Error(`Clé de stockage invalide : ${cle}`);
    return chemin;
  }
}
