import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AjouterMembreDto, CreerFamilleDto, EnigmeDto, PreferencesDto, ReponseDto } from './familles.dto';
import { FamillesService } from './familles.service';

/**
 * API du Super Secret Santa. Chaque membre s'identifie avec le jeton de son lien
 * personnel (Authorization: Bearer …). Ni les solutions ni les tirages cachés ne sortent d'ici.
 */
@ApiTags('secret-santa')
@ApiBearerAuth()
@Controller()
export class FamillesController {
  constructor(private readonly service: FamillesService) {}

  @Post('familles')
  creer(@Body() dto: CreerFamilleDto) {
    return this.service.creer(dto);
  }

  @Get('invitations/:code')
  infosInvitation(@Param('code') code: string) {
    return this.service.infosInvitation(code);
  }

  @Post('invitations/:code')
  rejoindre(@Param('code') code: string, @Body() dto: AjouterMembreDto) {
    return this.service.rejoindre(code, dto.prenom);
  }

  @Post('famille/invitation')
  async changerLienFamille(@Headers('authorization') auth?: string) {
    return this.service.changerLienFamille(await this.service.authentifier(auth));
  }

  @Get('moi')
  async moi(@Headers('authorization') auth?: string) {
    return this.service.moi(await this.service.authentifier(auth));
  }

  @Put('moi/preferences')
  @HttpCode(204)
  async preferences(@Body() dto: PreferencesDto, @Headers('authorization') auth?: string) {
    await this.service.majPreferences(await this.service.authentifier(auth), dto);
  }

  @Put('moi/enigme')
  @HttpCode(204)
  async enigme(@Body() dto: EnigmeDto, @Headers('authorization') auth?: string) {
    await this.service.majEnigme(await this.service.authentifier(auth), dto);
  }

  @Post('moi/reponse')
  @HttpCode(200)
  async reponse(@Body() dto: ReponseDto, @Headers('authorization') auth?: string) {
    return this.service.repondre(await this.service.authentifier(auth), dto.reponse);
  }

  @Post('famille/membres')
  async ajouter(@Body() dto: AjouterMembreDto, @Headers('authorization') auth?: string) {
    return this.service.ajouterMembre(await this.service.authentifier(auth), dto);
  }

  @Delete('famille/membres/:id')
  @HttpCode(204)
  async retirer(@Param('id', ParseUUIDPipe) id: string, @Headers('authorization') auth?: string) {
    await this.service.retirerMembre(await this.service.authentifier(auth), id);
  }

  @Post('famille/membres/:id/lien')
  async nouveauLien(@Param('id', ParseUUIDPipe) id: string, @Headers('authorization') auth?: string) {
    return this.service.nouveauLien(await this.service.authentifier(auth), id);
  }

  @Get('famille/etat')
  async etat(@Headers('authorization') auth?: string) {
    return this.service.etat(await this.service.authentifier(auth));
  }

  @Post('famille/tirage')
  @HttpCode(204)
  async tirage(@Headers('authorization') auth?: string) {
    await this.service.tirage(await this.service.authentifier(auth));
  }
}
