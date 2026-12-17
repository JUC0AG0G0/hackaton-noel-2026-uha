import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Post,
  Put,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength, ValidateIf } from 'class-validator';
import type { Response } from 'express';
import { FamillesService } from '../familles/familles.service';
import { CadeauxService, TAILLE_MAX_OCTETS, type FichierRecu } from './cadeaux.service';

export class DepotCadeauDto {
  @ApiPropertyOptional({ description: 'Lien offert (si pas de fichier)' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  lien?: string;

  @ApiPropertyOptional({ description: 'Petit mot pour le destinataire' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  message?: string;
}

export class OuvertureDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: '2026-12-24T20:00:00+01:00', description: 'null : retour au 25 décembre' })
  @ValidateIf((dto: OuvertureDto) => dto.ouvertureLe !== null)
  @IsDateString()
  ouvertureLe: string | null;
}

@ApiTags('cadeaux')
@ApiBearerAuth()
@Controller()
export class CadeauxController {
  constructor(
    private readonly familles: FamillesService,
    private readonly cadeaux: CadeauxService,
  ) {}

  @Get('moi/cadeaux')
  async vue(@Headers('authorization') auth?: string) {
    return this.cadeaux.vue(await this.familles.authentifier(auth));
  }

  @Put('moi/cadeau')
  @HttpCode(204)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('fichier', { limits: { fileSize: TAILLE_MAX_OCTETS, files: 1 } }))
  async deposer(@Body() dto: DepotCadeauDto, @UploadedFile() fichier?: FichierRecu, @Headers('authorization') auth?: string) {
    await this.cadeaux.deposer(await this.familles.authentifier(auth), dto, fichier);
  }

  @Delete('moi/cadeau')
  @HttpCode(204)
  async retirer(@Headers('authorization') auth?: string) {
    await this.cadeaux.retirer(await this.familles.authentifier(auth));
  }

  @Post('moi/cadeau/ouvrir')
  @HttpCode(200)
  async ouvrir(@Headers('authorization') auth?: string) {
    return this.cadeaux.ouvrir(await this.familles.authentifier(auth));
  }

  @Get('moi/cadeau/fichier')
  async fichier(@Res({ passthrough: true }) reponse: Response, @Headers('authorization') auth?: string) {
    const { flux, typeMime } = await this.cadeaux.fichier(await this.familles.authentifier(auth));
    reponse.set({ 'Content-Type': typeMime, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    return new StreamableFile(flux);
  }

  @Put('famille/ouverture')
  @HttpCode(204)
  async ouverture(@Body() dto: OuvertureDto, @Headers('authorization') auth?: string) {
    await this.cadeaux.majOuverture(await this.familles.authentifier(auth), dto.ouvertureLe);
  }
}
