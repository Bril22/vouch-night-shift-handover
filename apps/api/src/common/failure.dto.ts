import { ApiProperty } from '@nestjs/swagger';

export const FAILURE_CODES = [
  'INVALID_INPUT',
  'REQUEST_REJECTED',
  'GENERATION_FAILED',
  'NOT_READY',
  'INTERNAL_ERROR',
] as const;

export class FailureDetailDto {
  @ApiProperty({ enum: FAILURE_CODES })
  code: (typeof FAILURE_CODES)[number];

  @ApiProperty({ example: 'The request body is not valid.' })
  message: string;

  @ApiProperty({
    type: [String],
    required: false,
    example: ['morningDate must be a real date like 2026-05-30'],
  })
  details?: string[];
}

export class FailureDto {
  @ApiProperty({ format: 'uuid' })
  requestId: string;

  @ApiProperty()
  error: FailureDetailDto;
}
