import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiFailure } from '../docs/api-failure.decorator.js';

export class HealthDto {
  @ApiProperty({ enum: ['ok'] })
  status: 'ok';
}

@ApiTags('Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly config: ConfigService) {}

  @Get()
  @ApiOperation({ summary: 'Check that the service can generate handovers' })
  @ApiOkResponse({ type: HealthDto })
  @ApiFailure(503, 'The model credentials are missing')
  check(): HealthDto {
    const credentials =
      this.config.get('ANTHROPIC_API_KEY') || this.config.get('ANTHROPIC_AUTH_TOKEN');
    if (!credentials) throw new ServiceUnavailableException('Model credentials are missing.');
    return { status: 'ok' };
  }
}
