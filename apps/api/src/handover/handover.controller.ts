import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { RequestWithId } from '../common/request-id.middleware.js';
import { ApiFailure } from '../docs/api-failure.decorator.js';
import { HandoverRequestDto } from './dto/handover-request.dto.js';
import { HandoverDto } from './dto/handover-response.dto.js';
import { HandoverService } from './handover.service.js';

@ApiTags('Handover')
@Controller('handover')
export class HandoverController {
  constructor(private readonly handoverService: HandoverService) {}

  @Post()
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @ApiOperation({ summary: 'Generate the handover for one morning' })
  @ApiOkResponse({ type: HandoverDto })
  @ApiFailure(400, 'Malformed JSON, an invalid date or a wrong field type')
  @ApiFailure(413, 'The body is larger than 1 MB')
  @ApiFailure(429, 'More than 10 requests in a minute')
  @ApiFailure(502, 'The logs could not be read. This never looks like an empty handover.')
  generate(@Body() body: HandoverRequestDto, @Req() request: RequestWithId): Promise<HandoverDto> {
    return this.handoverService.generate(body, request.id);
  }
}
