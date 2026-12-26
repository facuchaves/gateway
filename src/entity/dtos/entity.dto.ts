import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EntityStatus } from '../entities/entity-status.enum';
import { ContactDto } from './contact.dto';
import { CreateEntityRequestDto } from './create-entity-request.dto';

export class EntityDto extends CreateEntityRequestDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiPropertyOptional({ example: '2026-12-31' })
  dueDate?: string | null;

  @ApiProperty({ enum: EntityStatus })
  status: EntityStatus;

  @ApiProperty({ type: ContactDto })
  contact: ContactDto;
}
