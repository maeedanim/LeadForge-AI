
import {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateLeadsTable1767225600000
  implements MigrationInterface
{
  name = 'CreateLeadsTable1767225600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "leads_status_enum" AS ENUM (
        'NEW',
        'CONTACTED',
        'QUALIFIED',
        'CLOSED'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "leads_analysis_status_enum" AS ENUM (
        'PENDING',
        'COMPLETED',
        'FAILED'
      )
    `);

    await queryRunner.query(`
      CREATE TYPE "leads_category_enum" AS ENUM (
        'HOT',
        'WARM',
        'COLD'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "leads" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(120) NOT NULL,
        "email" varchar(254) NOT NULL,
        "phone" varchar(30),
        "company" varchar(150),
        "message" text NOT NULL,
        "status" "leads_status_enum" NOT NULL DEFAULT 'NEW',
        "analysisStatus" "leads_analysis_status_enum"
          NOT NULL DEFAULT 'PENDING',
        "analysisStartedAt" timestamptz,
        "category" "leads_category_enum",
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "updatedAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_leads" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_leads_email_lower"
      ON "leads" (LOWER("email"))
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_leads_status_category"
      ON "leads" ("status", "category")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_leads_status_category"
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "UQ_leads_email_lower"
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS "leads"
    `);

    await queryRunner.query(`
      DROP TYPE IF EXISTS "leads_category_enum"
    `);

    await queryRunner.query(`
      DROP TYPE IF EXISTS "leads_analysis_status_enum"
    `);

    await queryRunner.query(`
      DROP TYPE IF EXISTS "leads_status_enum"
    `);
  }
}
