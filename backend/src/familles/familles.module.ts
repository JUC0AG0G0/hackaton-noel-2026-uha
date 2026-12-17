import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FamillesController } from './familles.controller';
import { FamillesService } from './familles.service';
import { Famille } from './famille.entity';
import { Membre } from './membre.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Famille, Membre])],
  controllers: [FamillesController],
  providers: [FamillesService],
})
export class FamillesModule {}
