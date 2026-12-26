import { Column } from 'typeorm';

export class Contact {
  @Column()
  email: string;

  @Column({ nullable: true })
  phone?: string | null;
}
