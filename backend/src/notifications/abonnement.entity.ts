import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Membre } from '../familles/membre.entity';

/**
 * Abonnement aux notifications web d'un appareil : un membre peut en avoir plusieurs, et un même
 * appareil peut suivre plusieurs groupes (un abonnement par membre).
 */
@Entity()
@Unique(['membre', 'endpoint'])
export class Abonnement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Membre, { onDelete: 'CASCADE', nullable: false })
  membre: Membre;

  @Column({ type: 'text' })
  endpoint: string;

  @Column({ type: 'varchar', length: 200 })
  p256dh: string;

  @Column({ type: 'varchar', length: 100 })
  auth: string;

  @CreateDateColumn()
  creeLe: Date;
}
