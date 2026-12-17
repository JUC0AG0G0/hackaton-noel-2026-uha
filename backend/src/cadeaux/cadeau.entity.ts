import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Membre } from '../familles/membre.entity';

export type TypeCadeau = 'lien' | 'image' | 'video';

/** Cadeau dématérialisé déposé par un père Noël pour son destinataire (un par père Noël). */
@Entity()
export class Cadeau {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Le père Noël : jamais révélé au destinataire. */
  @ManyToOne(() => Membre, { onDelete: 'CASCADE', nullable: false })
  pereNoel: Membre;

  @Column({ type: 'uuid' })
  destinataireId: string;

  @Column({ type: 'varchar', length: 10 })
  type: TypeCadeau;

  /** Pour un lien : l'adresse ; pour un fichier : son nom d'origine. */
  @Column({ type: 'varchar', length: 2000, nullable: true })
  lien: string | null;

  /** Clé de l'objet dans le stockage S3/MinIO. */
  @Column({ type: 'varchar', length: 200, nullable: true })
  cle: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  typeMime: string | null;

  @Column({ type: 'varchar', length: 500, default: '' })
  message: string;

  @Column({ default: false })
  ouvert: boolean;

  @CreateDateColumn()
  creeLe: Date;
}
