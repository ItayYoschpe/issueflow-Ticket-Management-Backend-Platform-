import { Entity, PrimaryGeneratedColumn, Column, Unique } from 'typeorm';

@Entity('ticket_dependencies')
@Unique(['ticketId', 'blockedById'])
export class TicketDependency {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  ticketId: number;

  @Column()
  blockedById: number;
}
