import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { RequestWithId } from '../common/request-id.middleware.js';
import { HandoverRequestDto } from './dto/handover-request.dto.js';
import { type Handover, HandoverService } from './handover.service.js';

@Controller('handover')
export class HandoverController {
  constructor(private readonly handoverService: HandoverService) {}

  @Post()
  @HttpCode(200)
  generate(@Body() body: HandoverRequestDto, @Req() request: RequestWithId): Promise<Handover> {
    return this.handoverService.generate(body, request.id);
  }
}
