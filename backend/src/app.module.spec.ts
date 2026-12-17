import { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { AppModule, typeOrmOptions } from './app.module';

describe('AppModule', () => {
  it('déclare le module racine', () => {
    expect(AppModule).toBeDefined();
  });

  it('utilise les valeurs de dev par défaut', () => {
    const options = typeOrmOptions(new ConfigService({}));
    expect(options).toMatchObject({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'hackathon',
      password: '',
      database: 'hackathon',
      autoLoadEntities: true,
      synchronize: false,
    });
  });

  it("lit la connexion depuis l'environnement", () => {
    const options = typeOrmOptions(
      new ConfigService({
        DB_HOST: 'db',
        DB_PORT: '6543',
        DB_USER: 'projet',
        DB_PASSWORD: 'secret-de-test',
        DB_NAME: 'projet',
        DB_SYNC: 'true',
      }),
    );
    expect(options).toMatchObject({
      host: 'db',
      port: 6543,
      username: 'projet',
      database: 'projet',
      synchronize: true,
    });
  });
});
