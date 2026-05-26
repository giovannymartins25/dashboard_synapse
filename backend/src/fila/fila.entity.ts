import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';
import { Usuario } from '../usuarios/usuario.entity';

export enum StatusFila {
  AGUARDANDO = 'aguardando',
  EM_ATENDIMENTO = 'em_atendimento',
  ATENDIDO = 'atendido',
  CANCELADO = 'cancelado',
}

@Entity('fila_ubs')
export class FilaUbs {
  @PrimaryGeneratedColumn({ name: 'id_fila' })
  id: number;

  @ManyToOne(() => Paciente, { nullable: false })
  @JoinColumn({ name: 'paciente_id' })
  paciente: Paciente;

  @ManyToOne(() => Ubs, { nullable: false })
  @JoinColumn({ name: 'ubs_id' })
  ubs: Ubs;

  @Column({
    name: 'status_fila',
    type: 'enum',
    enum: StatusFila,
    default: StatusFila.AGUARDANDO,
  })
  status: StatusFila;

  @CreateDateColumn({ name: 'data_entrada' })
  dataEntrada: Date;

  @Column({ name: 'data_chamada', type: 'datetime', nullable: true })
  dataChamada: Date | null;

  @Column({ name: 'data_saida', type: 'datetime', nullable: true })
  dataSaida: Date | null;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'criado_por_usuario_id' })
  criadoPor: Usuario | null;
}
