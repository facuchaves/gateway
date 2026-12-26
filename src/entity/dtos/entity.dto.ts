import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EntityStatus } from '../entities/entity-status.enum';
import { ContactDto } from './contact.dto';

export class EntityDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Rebeca' })
  name: string;

  @ApiProperty({ example: 67 })
  score: number;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ enum: EntityStatus })
  status: EntityStatus;

  @ApiPropertyOptional({ example: '2026-12-31' })
  dueDate?: string | null;

  @ApiProperty({ type: ContactDto })
  contact: ContactDto;

  @ApiPropertyOptional({
    nullable: true,
    example: null,
    description:
      'URL publica generada al subir la imagen. Queda en null si la entidad no tiene archivo.',
  })
  imageUrl?: string | null;
}
