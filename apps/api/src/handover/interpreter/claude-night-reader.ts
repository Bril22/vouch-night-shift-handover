import { Anthropic } from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { Logger } from '@nestjs/common';
import type { Entry } from '../domain/entry.js';
import { type NightReading, nightReadingSchema } from '../domain/fact.js';
import { GenerationFailedError, NightReader } from './night-reader.js';
import { SYSTEM_PROMPT, buildUserMessage } from './prompt.js';

export interface ClaudeOptions {
  model: string;
  effort: 'low' | 'medium' | 'high';
}

const REQUEST_LIMITS = { timeout: 80_000, maxRetries: 2 };

export class ClaudeNightReader extends NightReader {
  private readonly logger = new Logger(ClaudeNightReader.name);

  constructor(
    private readonly client: Pick<Anthropic, 'beta'>,
    private readonly options: ClaudeOptions,
  ) {
    super();
  }

  async read(entries: Entry[]): Promise<NightReading> {
    const startedAt = Date.now();
    const message = await this.request(entries);

    this.logger.log({
      event: 'model.completed',
      morning: entries[0]?.morning,
      entries: entries.length,
      model: message.model,
      stopReason: message.stop_reason,
      inputTokens: message.usage.input_tokens,
      outputTokens: message.usage.output_tokens,
      durationMs: Date.now() - startedAt,
    });

    if (message.stop_reason !== 'end_turn' || !message.parsed_output) {
      throw new GenerationFailedError(`model stopped with ${message.stop_reason}`);
    }
    return message.parsed_output;
  }

  private async request(entries: Entry[]) {
    try {
      return await this.client.beta.messages.parse(
        {
          model: this.options.model,
          max_tokens: 16_000,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: buildUserMessage(entries) }],
          output_config: {
            effort: this.options.effort,
            format: betaZodOutputFormat(nightReadingSchema),
          },
        },
        REQUEST_LIMITS,
      );
    } catch (error) {
      throw new GenerationFailedError(describeFailure(error), { cause: error });
    }
  }
}

export function describeFailure(error: unknown): string {
  if (error instanceof Anthropic.APIConnectionTimeoutError) return 'model timed out';
  if (error instanceof Anthropic.APIConnectionError) return 'model could not be reached';
  if (error instanceof Anthropic.APIError) return `model returned status ${error.status}`;
  if (error instanceof Error && /authentication/i.test(error.message)) {
    return 'model credentials are missing';
  }
  return 'model output was not valid';
}
