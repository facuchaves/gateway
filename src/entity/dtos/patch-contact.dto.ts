import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class PatchContactDto {
  @ApiPropertyOptional({ example: 'pepe@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '11111111', nullable: true })
  @IsOptional()
  @IsString()
  phone?: string | null;
}
