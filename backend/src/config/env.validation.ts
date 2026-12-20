
import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  PORT: Joi.number().port().default(3000),

  FRONTEND_ORIGIN: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .default('http://localhost:5173'),

  DATABASE_HOST: Joi.string().required(),
  DATABASE_PORT: Joi.number().port().default(5432),
  DATABASE_USER: Joi.string().required(),
  DATABASE_PASSWORD: Joi.string().min(1).required(),
  DATABASE_NAME: Joi.string().required(),

  AI_API_KEY: Joi.string().allow('').default(''),
  AI_MODEL: Joi.string().allow('').default(''),
  AI_TIMEOUT_MS: Joi.number()
    .integer()
    .min(1000)
    .max(120000)
    .default(15000),

  RESEND_API_KEY: Joi.string().allow('').default(''),
  EMAIL_FROM: Joi.string()
    .email()
    .default('onboarding@resend.dev'),
  SALES_NOTIFY_EMAIL: Joi.string()
    .email()
    .allow('')
    .default(''),

  ANALYSIS_STALE_AFTER_SECONDS: Joi.number()
    .integer()
    .min(1)
    .default(300),
}).unknown(true);
