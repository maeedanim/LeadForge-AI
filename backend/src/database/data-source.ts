
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '../config/database.config';

// The backend runs from its own directory.
// The actual environment file is in the repository root.
config({
  path: resolve(process.cwd(), '..', '.env'),
});

export default new DataSource(
  createDatabaseOptions(process.env),
);
