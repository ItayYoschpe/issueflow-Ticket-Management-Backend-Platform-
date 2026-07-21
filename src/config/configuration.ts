export interface AppConfig {
  nodeEnv: string;
  port: number;
  database: {
    host: string;
    port: number;
    username: string;
    password: string;
    name: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  corsOrigin: string;
  uploads: {
    dir: string;
    maxSizeMb: number;
  };
}

/**
 * Maps validated environment variables into a single typed config object,
 * registered as the `app` namespace on ConfigService (see AppModule).
 */
export default (): { app: AppConfig } => ({
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT) || 3000,
    database: {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'issueflow',
      password: process.env.DB_PASSWORD || 'issueflow',
      name: process.env.DB_NAME || 'issueflow',
    },
    jwt: {
      secret: process.env.JWT_SECRET || 'issueflow-dev-secret-change-me',
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    },
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    uploads: {
      dir: process.env.UPLOAD_DIR || 'uploads',
      maxSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB) || 10,
    },
  },
});
