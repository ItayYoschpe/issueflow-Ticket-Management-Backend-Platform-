import * as Joi from 'joi';

/**
 * Validates process.env at bootstrap time so the application fails fast with
 * a readable error instead of crashing later with a confusing stack trace.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USER: Joi.string().default('issueflow'),
  DB_PASSWORD: Joi.string().default('issueflow'),
  DB_NAME: Joi.string().default('issueflow'),

  JWT_SECRET: Joi.string().min(8).default('issueflow-dev-secret-change-me'),
  JWT_EXPIRES_IN: Joi.string().default('1h'),

  CORS_ORIGIN: Joi.string().default('http://localhost:5173'),

  UPLOAD_DIR: Joi.string().default('uploads'),
  MAX_UPLOAD_SIZE_MB: Joi.number().default(10),
});
