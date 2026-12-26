import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { Contact } from './contact.embed';
import { EntityStatus } from './entity-status.enum';

@Entity({ name: 'genericentity' })
export class GenericEntity {
  @PrimaryGeneratedColumn({ name: 'entity_id' })
  id: number;

  @Column()
  name: string;

  @Column({ type: 'int' })
  score: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'varchar', length: 20, default: EntityStatus.DRAFT })
  status: EntityStatus;

  @Column({ type: 'date', nullable: true })
  dueDate: string | Date | null;

  @Column(() => Contact)
  contact: Contact;

  @Column({ type: 'varchar', length: 255, nullable: true })
  imageKey: string | null;
}
