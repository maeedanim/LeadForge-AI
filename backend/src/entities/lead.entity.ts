import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import {
  LeadAnalysisStatus,
  LeadCategory,
  LeadStatus,
} from '../modules/leads/enums/lead.enums';

@Entity({ name: 'leads' })
@Index('IDX_leads_status_category', ['status', 'category'])
@Index('UQ_leads_email_lower', { synchronize: false })
export class Lead {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 120 })
  name!: string;

  @Column({ type: 'varchar', length: 254 })
  email!: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 150, nullable: true })
  company!: string | null;

  @Column({ type: 'text' })
  message!: string;

  @Column({
    type: 'enum',
    enum: LeadStatus,
    enumName: 'leads_status_enum',
    default: LeadStatus.NEW,
  })
  status!: LeadStatus;

  @Column({
    type: 'enum',
    enum: LeadAnalysisStatus,
    enumName: 'leads_analysis_status_enum',
    default: LeadAnalysisStatus.PENDING,
  })
  analysisStatus!: LeadAnalysisStatus;

  @Column({
    type: 'timestamptz',
    nullable: true,
  })
  analysisStartedAt!: Date | null;

  @Column({
    type: 'enum',
    enum: LeadCategory,
    enumName: 'leads_category_enum',
    nullable: true,
  })
  category!: LeadCategory | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
