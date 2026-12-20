
import { registerAs } from '@nestjs/config';

export default registerAs('ai', () => ({
  apiKey: process.env.AI_API_KEY ?? '',
  model: process.env.AI_MODEL ?? '',
  timeoutMs: Number(process.env.AI_TIMEOUT_MS ?? 15000),
}));
