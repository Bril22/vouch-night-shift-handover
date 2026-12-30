import { ApiResponse } from '@nestjs/swagger';
import { FailureDto } from '../common/failure.dto.js';

export const ApiFailure = (status: number, description: string): MethodDecorator =>
  ApiResponse({ status, description, type: FailureDto });
