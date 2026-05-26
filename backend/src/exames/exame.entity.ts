import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CicloAtendimento } from '../ciclos/ciclo.entity';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';

export enum StatusExame {
  SOLICITADO = 'solicitado',
  AGENDADO = 'agendado',
  CONCLUIDO = 'concluido',
  RESULTADO_DISPONIVEL = 'resultado_disponivel',
  CANCELADO = 'cancelado',
}

@Entity('exame')
export class Exame {
  @PrimaryGeneratedColumn({ name: 'id_exame' })
  id: number;

  @ManyToOne(() => CicloAtendimento, { nullable: true })
  @JoinColumn({ name: 'ciclo_id' })
  ciclo: CicloAtendimento | null;

  @ManyToOne(() => Paciente, { nullable: false })
  @JoinColumn({ name: 'paciente_id' })
  paciente: Paciente;

  @ManyToOne(() => Ubs, { nullable: false })
  @JoinColumn({ name: 'ubs_id' })
  ubs: Ubs;

  @Column({ name: 'tipo_exame', type: 'varchar', length: 120 })
  tipoExame: string;

  @Column({
    name: 'status_exame',
    type: 'enum',
    enum: StatusExame,
    default: StatusExame.SOLICITADO,
  })
  status: StatusExame;

  @CreateDateColumn({ name: 'data_solicitacao' })
  dataSolicitacao: Date;

  @Column({ name: 'data_agendada', type: 'datetime', nullable: true })
  dataAgendada: Date | null;

  @Column({ name: 'data_realizada', type: 'datetime', nullable: true })
  dataRealizada: Date | null;

  @Column({ name: 'data_resultado_disponivel', type: 'datetime', nullable: true })
  dataResultadoDisponivel: Date | null;

  @Column({ name: 'local_exame', type: 'varchar', length: 180, nullable: true })
  localExame: string | null;

  @Column({
    name: 'local_retirada_resultado',
    type: 'varchar',
    length: 180,
    nullable: true,
  })
  localRetiradaResultado: string | null;
}
