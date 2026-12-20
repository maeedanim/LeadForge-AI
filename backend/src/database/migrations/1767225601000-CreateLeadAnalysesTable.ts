import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateLeadAnalysesTable1767225601000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "lead_analyses_status_enum"
      AS ENUM ('COMPLETED', 'FAILED')
    `);

    await queryRunner.createTable(
      new Table({
        name: 'lead_analyses',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'leadId',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'category',
            type: 'leads_category_enum',
            isNullable: true,
          },
          {
            name: 'summary',
            type: 'varchar',
            length: '300',
            isNullable: true,
          },
          {
            name: 'recommendedAction',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'reasoning',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'provider',
            type: 'varchar',
            length: '50',
            isNullable: false,
          },
          {
            name: 'model',
            type: 'varchar',
            length: '150',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'lead_analyses_status_enum',
            isNullable: false,
          },
          {
            name: 'error',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamptz',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    await queryRunner.createForeignKey(
      'lead_analyses',
      new TableForeignKey({
        name: 'FK_lead_analyses_lead_id',
        columnNames: ['leadId'],
        referencedTableName: 'leads',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      'lead_analyses',
      new TableIndex({
        name: 'IDX_lead_analyses_lead_id',
        columnNames: ['leadId'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('lead_analyses');

    await queryRunner.query(`
      DROP TYPE "lead_analyses_status_enum"
    `);
  }
}