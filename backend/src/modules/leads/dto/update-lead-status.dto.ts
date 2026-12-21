import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { LeadStatus } from '../enums/lead.enums';

export class UpdateLeadStatusDto {
  @ApiProperty({
    enum: LeadStatus,
    example: LeadStatus.CONTACTED,
  })
  @IsEnum(LeadStatus)
  status!: LeadStatus;
}
