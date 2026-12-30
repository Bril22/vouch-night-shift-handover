import { ApiProperty } from '@nestjs/swagger';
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
  @ApiProperty({ example: 'lumen-sg' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Lumen Boutique Hotel' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '+08:00', description: 'UTC offset of the hotel' })
  @IsUtcOffset()
  timezone: string;
}

export class HotelEventDto {
  @ApiProperty({ example: 'evt_0014', description: 'Unique within the request' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: '2026-05-30T00:45:00+08:00', description: 'Needs an offset' })
  @IsTimestamp()
  timestamp: string;

  @ApiProperty({ example: 'deposit_issue' })
  @IsString()
  @IsNotEmpty()
  type: string;

  @ApiProperty({ type: String, nullable: true, required: false, example: '309' })
  @IsOptional()
  @IsString()
  room?: string | null;

  @ApiProperty({ type: String, nullable: true, required: false, example: null })
  @IsOptional()
  @IsString()
  guest?: string | null;

  @ApiProperty({ maxLength: 5_000, example: 'The SGD 100 deposit was never collected.' })
  @IsString()
  @MaxLength(5_000)
  description: string;

  @ApiProperty({ example: 'unresolved' })
  @IsString()
  @IsNotEmpty()
  status: string;
}

export class HandoverRequestDto {
  @ApiProperty()
  @IsDefined()
  @ValidateNested()
  @Type(() => HotelDto)
  hotel: HotelDto;

  @ApiProperty({ type: [HotelEventDto], maxItems: 1_000 })
  @IsArray()
  @ArrayMaxSize(1_000)
  @ValidateNested({ each: true })
  @Type(() => HotelEventDto)
  events: HotelEventDto[];

  @ApiProperty({
    maxLength: 100_000,
    example: '## Night of 28 May → 29 May\n\n- Room 112 aircon is still broken.',
    description: 'Free-text night log in any language. May be empty.',
  })
  @IsString()
  @MaxLength(100_000)
  proseText: string;

  @ApiProperty({ example: '2026-05-30', description: 'The shift ends on this day at 07:00' })
  @IsCalendarDate()
  morningDate: string;
}
