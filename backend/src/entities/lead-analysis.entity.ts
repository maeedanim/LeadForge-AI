import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Lead } from '../entities/lead.entity';
import { LeadCategory } from '../modules/leads/enums/lead.enums';
import { AnalysisStatus } from '../modules/analysis/enums/analysis-status.enum';

@Entity({ name: 'lead_analyses' })
@Index('IDX_lead_analyses_lead_id', ['leadId'])
export class LeadAnalysis {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  leadId!: string;

  @ManyToOne(() => Lead, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'leadId' })
  lead!: Lead;

  @Column({
    type: 'enum',
    enum: LeadCategory,
    enumName: 'leads_category_enum',
    nullable: true,
  })
  category!: LeadCategory | null;

  @Column({ type: 'varchar', length: 300, nullable: true })
  summary!: string | null;

  @Column({ type: 'text', nullable: true })
  recommendedAction!: string | null;

  @Column({ type: 'text', nullable: true })
  reasoning!: string | null;

  @Column({ type: 'varchar', length: 50 })
  provider!: string;

  @Column({ type: 'varchar', length: 150 })
  model!: string;

  @Column({
    type: 'enum',
    enum: AnalysisStatus,
    enumName: 'lead_analyses_status_enum',
  })
  status!: AnalysisStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  error!: string | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
