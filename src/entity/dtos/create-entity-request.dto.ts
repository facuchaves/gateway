import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { EntityStatus } from '../entities/entity-status.enum';
import { ContactDto } from './contact.dto';

export class CreateEntityRequestDto {
  @ApiProperty({ example: 'Rebeca' })
  @IsString()
  name: string;

  @ApiProperty({ minimum: 0, maximum: 100, example: 67 })
  @IsInt()
  @Min(0)
  @Max(100)
  score: number;

  @ApiPropertyOptional({ example: 'Una entidad de prueba' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiProperty({ example: true })
  @IsBoolean()
  active: boolean;

  @ApiProperty({ enum: EntityStatus, example: EntityStatus.ACTIVE })
  @IsEnum(EntityStatus)
  status: EntityStatus;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  @ApiProperty({ type: ContactDto })
  @ValidateNested()
  @Type(() => ContactDto)
  contact: ContactDto;
}
