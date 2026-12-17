import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsEmail,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  ValidateNested,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { TYPES_ENIGME, type TypeEnigme } from '../enigmes/enigmes';
import { WEBHOOK_SLACK } from '../notifications/slack.service';
import { INTERETS } from './interets';

export class CreerFamilleDto {
  @ApiProperty({ example: 'Les collègues du 3e' })
  @IsString()
  @Length(1, 80)
  nom: string;

  @ApiProperty({ example: 'Réveillon de Noël' })
  @IsString()
  @Length(1, 80)
  evenement: string;

  @ApiPropertyOptional({ example: '2026-12-24', description: 'Facultative : sans date, le groupe est supprimé 60 jours après sa création' })
  @IsOptional()
  @IsDateString({ strict: true })
  dateEvenement?: string;

  @ApiProperty({ example: 'Jules', description: "Prénom de l'administrateur, qui participe aussi" })
  @IsString()
  @Length(1, 40)
  prenom: string;
}

export class AjouterMembreDto {
  @ApiProperty({ example: 'Mamie' })
  @IsString()
  @Length(1, 40)
  prenom: string;
}

export class PreferencesDto {
  @ApiProperty({ type: [String], description: 'Identifiants des membres à qui il refuse d’offrir' })
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  refus: string[];

  @ApiProperty({ type: [String], enum: INTERETS })
  @IsArray()
  @ArrayMaxSize(INTERETS.length)
  @IsIn(INTERETS, { each: true })
  interets: string[];
}

export class EnigmeDto {
  @ApiProperty({ enum: TYPES_ENIGME })
  @IsIn(TYPES_ENIGME)
  type: TypeEnigme;

  @ApiProperty({ description: 'Mise en scène de l’énigme' })
  @IsString()
  @Length(1, 1000)
  scenario: string;

  @ApiProperty()
  @IsString()
  @Length(1, 300)
  question: string;

  @ApiProperty({ description: 'Bonne réponse (pour un QCM : l’index du bon choix, à partir de 0)' })
  @IsString()
  @Length(1, 100)
  solution: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  choix?: string[];

  @ApiPropertyOptional({ description: 'Décalage du code de César (1 à 25)' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(25)
  decalage?: number;

  @ApiPropertyOptional({ description: 'Affiché après plusieurs mauvaises réponses' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  indice?: string;
}

export class ReponseDto {
  @ApiProperty()
  @IsString()
  @Length(1, 100)
  reponse: string;
}

export class ContactDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: 'jules@exemple.fr', description: 'null ou vide pour ne plus recevoir d’e-mails' })
  @ValidateIf((dto: ContactDto) => !!dto.email)
  @IsEmail({}, { message: 'Adresse e-mail invalide' })
  @MaxLength(254)
  email: string | null;
}

export class SlackDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://hooks.slack.com/services/T000/B000/XXXX' })
  @ValidateIf((dto: SlackDto) => !!dto.webhook)
  @Matches(WEBHOOK_SLACK, { message: 'L’adresse doit être un webhook entrant Slack (https://hooks.slack.com/services/…)' })
  webhook: string | null;
}

class ClesPushDto {
  @ApiProperty()
  @IsString()
  @Length(1, 200)
  p256dh: string;

  @ApiProperty()
  @IsString()
  @Length(1, 100)
  auth: string;
}

export class AbonnementPushDto {
  @ApiProperty()
  @IsString()
  @Length(1, 1000)
  endpoint: string;

  @ApiProperty({ type: ClesPushDto })
  @ValidateNested()
  @Type(() => ClesPushDto)
  keys: ClesPushDto;
}

export class DesabonnementPushDto {
  @ApiProperty()
  @IsString()
  @Length(1, 1000)
  endpoint: string;
}
