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
    example: 'http://127.0.0.1:8080/uploads/entities/1/a.png',
  })
  imageUrl?: string | null;
}
