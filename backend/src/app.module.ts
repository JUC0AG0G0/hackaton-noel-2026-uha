import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module';
import { CadeauxModule } from './cadeaux/cadeaux.module';
import { FamillesModule } from './familles/familles.module';
import { HealthController } from './health.controller';

/** Connexion PostgreSQL lue depuis l'environnement (valeurs de dev par défaut). */
export function typeOrmOptions(config: ConfigService) {
  return {
    type: 'postgres' as const,
    host: config.get<string>('DB_HOST', 'localhost'),
    port: Number(config.get('DB_PORT', 5432)),
    username: config.get<string>('DB_USER', 'hackathon'),
    password: config.get<string>('DB_PASSWORD', ''),
    database: config.get<string>('DB_NAME', 'hackathon'),
    // Les entités des modules sont chargées automatiquement
    autoLoadEntities: true,
    // true = les tables se créent/modifient toutes seules depuis les entités
    synchronize: config.get<string>('DB_SYNC') === 'true',
  };
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: typeOrmOptions,
    }),
    // Un module NestJS par domaine : ajoute-les ici (voir README, « Ajouter un module »).
    FamillesModule,
    AdminModule,
    CadeauxModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
