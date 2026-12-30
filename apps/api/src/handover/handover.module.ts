import { Anthropic } from '@anthropic-ai/sdk';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HandoverController } from './handover.controller.js';
import { HandoverService } from './handover.service.js';
import { CachedNightReader } from './interpreter/cached-night-reader.js';
import { ClaudeNightReader } from './interpreter/claude-night-reader.js';
import { NightReader } from './interpreter/night-reader.js';

@Module({
  controllers: [HandoverController],
  providers: [
    HandoverService,
    {
      provide: NightReader,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new CachedNightReader(
          new ClaudeNightReader(new Anthropic(), {
            model: config.get('CLAUDE_MODEL', 'claude-opus-5-6'),
            effort: config.get('CLAUDE_EFFORT', 'medium'),
          }),
        ),
    },
  ],
})
export class HandoverModule {}
