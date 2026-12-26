import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class ContactDto {
  @ApiProperty({ example: 'pepe@example.com' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '11111111' })
  @IsOptional()
  @IsString()
  phone?: string | null;
}
