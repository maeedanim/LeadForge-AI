import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

export class UpdateLeadDto {
  @ApiPropertyOptional({ example: 'John Smith', maxLength: 120 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ example: 'john@example.com', maxLength: 254 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ example: '+8801712345678', maxLength: 30 })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({ example: 'Acme Corporation', maxLength: 150 })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  company?: string | null;

  @ApiPropertyOptional({
    example: 'We need an enterprise plan for 100 users.',
    maxLength: 2000,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  message?: string;
}
