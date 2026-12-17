import { CreateBucketCommand, DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Injectable, Logger, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Readable } from 'stream';

/** Stockage des images et vidéos offertes, sur un S3 ou un stockage compatible local (RustFS) (privé : tout passe par l'API). */
@Injectable()
export class StockageService implements OnModuleInit {
  private readonly logger = new Logger('Stockage');
  private readonly client: S3Client | null;
  private readonly compartiment: string;

  constructor(config: ConfigService) {
    const adresse = config.get<string>('S3_ENDPOINT');
    const cle = config.get<string>('S3_ACCESS_KEY');
    this.compartiment = config.get<string>('S3_BUCKET', 'cadeaux');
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

  get actif(): boolean {
    return this.client !== null;
  }

  /** Crée le compartiment au démarrage s'il n'existe pas encore. */
  async onModuleInit(): Promise<void> {
    if (!this.client) return;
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
    await this.exiger().send(new PutObjectCommand({ Bucket: this.compartiment, Key: cle, Body: contenu, ContentType: typeMime }));
  }

  async lire(cle: string): Promise<Readable> {
    const objet = await this.exiger().send(new GetObjectCommand({ Bucket: this.compartiment, Key: cle }));
    return objet.Body as Readable;
  }

  async supprimer(cle: string): Promise<void> {
    try {
      await this.exiger().send(new DeleteObjectCommand({ Bucket: this.compartiment, Key: cle }));
    } catch (erreur) {
      this.logger.warn(`Suppression impossible de ${cle} : ${erreur instanceof Error ? erreur.message : String(erreur)}`);
    }
  }

  private exiger(): S3Client {
    if (!this.client) throw new ServiceUnavailableException('Le stockage des fichiers n’est pas configuré : offre plutôt un lien');
    return this.client;
  }
}
