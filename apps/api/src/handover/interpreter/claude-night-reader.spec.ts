import { Anthropic } from '@anthropic-ai/sdk';
import { makeEntry, makeReading } from '../../../test/builders.js';
import { ClaudeNightReader, describeFailure } from './claude-night-reader.js';
import { GenerationFailedError } from './night-reader.js';

const reading = { entries: [{ sourceId: 'evt_1', facts: [makeReading()] }] };
const reply = (change: object = {}) => ({
  model: 'claude-opus-5-6',
  stop_reason: 'end_turn',
  usage: { input_tokens: 10, output_tokens: 20 },
  parsed_output: reading,
  ...change,
});

function readerWith(parse: ReturnType<typeof vi.fn>) {
  const client = { beta: { messages: { parse } } } as unknown as Anthropic;
  return new ClaudeNightReader(client, { model: 'claude-opus-5-6', effort: 'medium' });
}

describe('ClaudeNightReader', () => {
  it('returns the structured reading', async () => {
    const parse = vi.fn().mockResolvedValue(reply());
    await expect(readerWith(parse).read([makeEntry()])).resolves.toEqual(reading);
    expect(parse.mock.calls[0][0]).toMatchObject({
      model: 'claude-opus-5-6',
      output_config: { effort: 'medium' },
    });
  });

  it.each([
    ['a refusal', reply({ stop_reason: 'refusal' })],
    ['output that was cut off', reply({ stop_reason: 'max_tokens' })],
    ['empty output', reply({ parsed_output: null })],
  ])('fails on %s', async (_name, message) => {
    const reader = readerWith(vi.fn().mockResolvedValue(message));
    await expect(reader.read([makeEntry()])).rejects.toBeInstanceOf(GenerationFailedError);
  });

  it('fails when the request fails', async () => {
    const reader = readerWith(vi.fn().mockRejectedValue(new Error('boom')));
    await expect(reader.read([makeEntry()])).rejects.toMatchObject({
      reason: 'model output was not valid',
    });
  });
});

describe('describeFailure', () => {
  it('names missing credentials', async () => {
    const client = new Anthropic({ apiKey: null, authToken: null, baseURL: 'http://localhost:9' });
    const reader = new ClaudeNightReader(client, { model: 'claude-opus-5-6', effort: 'medium' });
    await expect(reader.read([makeEntry()])).rejects.toMatchObject({
      reason: 'model credentials are missing',
    });
  });

  it('names the cause without repeating the provider message', () => {
    const overloaded = new Anthropic.APIError(529, undefined, 'secret detail', new Headers());
    expect(describeFailure(overloaded)).toBe('model returned status 529');
    expect(describeFailure(new Anthropic.APIConnectionTimeoutError())).toBe('model timed out');
    expect(describeFailure(new Anthropic.APIConnectionError({ message: 'x' }))).toBe(
      'model could not be reached',
    );
  });
});
