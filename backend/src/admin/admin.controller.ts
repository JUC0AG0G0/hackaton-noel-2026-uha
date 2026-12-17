import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';
import { AdminService } from './admin.service';

export class ReconduireDto {
  @ApiPropertyOptional({ example: '2027-12-24', description: 'Facultative' })
  @IsOptional()
  @IsDateString({ strict: true })
  dateEvenement?: string;
}

@ApiTags('administration')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('familles')
  lister(@Headers('authorization') auth?: string) {
    this.service.verifier(auth);
    return this.service.lister();
  }

  @Delete('familles/:id')
  @HttpCode(204)
  async supprimer(@Param('id', ParseUUIDPipe) id: string, @Headers('authorization') auth?: string) {
    this.service.verifier(auth);
    await this.service.supprimer(id);
  }

  @Post('familles/:id/reconduire')
  reconduire(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReconduireDto, @Headers('authorization') auth?: string) {
    this.service.verifier(auth);
    return this.service.reconduire(id, dto.dateEvenement);
  }
}
