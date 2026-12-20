
import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3000),
  frontendOrigin:
    process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
}));
