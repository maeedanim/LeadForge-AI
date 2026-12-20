
import {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

export class CreateNotificationsTable1767225602000
  implements MigrationInterface
{
  name = 'CreateNotificationsTable1767225602000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "notifications_channel_enum"
      AS ENUM ('EMAIL')
    `);

    await queryRunner.query(`
      CREATE TYPE "notifications_status_enum"
      AS ENUM ('PENDING', 'SENT', 'FAILED')
    `);

    await queryRunner.query(`
      CREATE TABLE "notifications" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "leadId" uuid NOT NULL,
        "channel" "notifications_channel_enum" NOT NULL,
        "recipient" character varying(320) NOT NULL,
        "status" "notifications_status_enum"
          NOT NULL DEFAULT 'PENDING',
        "attempts" integer NOT NULL DEFAULT 0,
        "providerMessageId" character varying(255),
        "error" character varying(500),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "FK_notifications_lead"
          FOREIGN KEY ("leadId")
          REFERENCES "leads"("id")
          ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_notifications_lead_channel"
      ON "notifications" ("leadId", "channel")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_notifications_status"
      ON "notifications" ("status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX "IDX_notifications_status"
    `);

    await queryRunner.query(`
      DROP INDEX "UQ_notifications_lead_channel"
    `);

    await queryRunner.query(`
      DROP TABLE "notifications"
    `);

    await queryRunner.query(`
      DROP TYPE "notifications_status_enum"
    `);

    await queryRunner.query(`
      DROP TYPE "notifications_channel_enum"
    `);
  }
}
