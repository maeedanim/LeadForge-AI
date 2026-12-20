
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';

import { LeadsService } from '../leads/leads.service';
import { LeadAnalysis } from '../../entities/lead-analysis.entity';
import { AnalysisService } from '../../modules/analysis/analysis.service';

@ApiTags('Analysis')
@Controller('leads/:id')
export class AnalysisController {
  constructor(
    private readonly analysisService: AnalysisService,
    private readonly leadsService: LeadsService,
  ) {}

  @Post('analyze')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Request AI analysis for a lead' })
  @ApiParam({ name: 'id', description: 'Lead UUID' })
  @ApiAcceptedResponse({ description: 'Analysis request accepted' })
  async analyze(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{
    message: string;
    leadId: string;
    analysisStatus: string;
  }> {
    const lead = await this.leadsService.requestAnalysis(id);

    return {
      message: 'Lead analysis request accepted',
      leadId: lead.id,
      analysisStatus: lead.analysisStatus,
    };
  }

  @Get('analyses')
  @ApiOperation({ summary: 'Get analysis history for a lead' })
  @ApiParam({ name: 'id', description: 'Lead UUID' })
  @ApiOkResponse({
    description: 'Analysis history retrieved successfully',
    type: LeadAnalysis,
    isArray: true,
  })
  async findHistory(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LeadAnalysis[]> {
    return this.analysisService.findHistory(id);
  }
}
