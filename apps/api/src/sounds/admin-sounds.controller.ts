import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ApiBearerAuth, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { SoundsService } from './sounds.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

export class UpdateSoundEventDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ description: '0–100' })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  volume?: number;

  @ApiPropertyOptional({ description: 'Arabic TTS text; null/empty = fully silent slot' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ttsText?: string | null;
}

export class AddSoundClipDto {
  @ApiPropertyOptional({ description: 'AUDIO asset id' })
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  assetId!: string;
}

@ApiTags('admin: platform sounds')
@ApiBearerAuth()
@Controller('admin/sounds')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
export class AdminSoundsController {
  constructor(private readonly sounds: SoundsService) {}

  @Get()
  list() {
    return this.sounds.listForAdmin();
  }

  @Put(':key')
  update(@Param('key') key: string, @Body() dto: UpdateSoundEventDto) {
    return this.sounds.update(key, dto);
  }

  @Post(':key/clips')
  @HttpCode(201)
  addClip(@Param('key') key: string, @Body() dto: AddSoundClipDto) {
    return this.sounds.addClip(key, dto.assetId);
  }

  @Delete(':key/clips/:clipId')
  @HttpCode(204)
  removeClip(@Param('key') key: string, @Param('clipId') clipId: string): Promise<void> {
    return this.sounds.removeClip(key, clipId);
  }
}
