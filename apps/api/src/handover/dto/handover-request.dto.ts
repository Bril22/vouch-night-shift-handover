import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDate, IsTimestamp, IsUtcOffset } from './validators.js';

export class HotelDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsUtcOffset()
  timezone: string;
}

export class HotelEventDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsTimestamp()
  timestamp: string;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsOptional()
  @IsString()
  room?: string | null;

  @IsOptional()
  @IsString()
  guest?: string | null;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5_000)
  description: string;

  @IsString()
  @IsNotEmpty()
  status: string;
}

export class HandoverRequestDto {
  @IsDefined()
  @ValidateNested()
  @Type(() => HotelDto)
  hotel: HotelDto;

  @IsArray()
  @ArrayMaxSize(1_000)
  @ValidateNested({ each: true })
  @Type(() => HotelEventDto)
  events: HotelEventDto[];

  @IsString()
  @MaxLength(100_000)
  proseText: string;

  @IsCalendarDate()
  morningDate: string;
}
