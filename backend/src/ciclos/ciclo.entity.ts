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

export enum StatusCiclo {
  EXAME_AGENDADO = 'exame_agendado',
  EXAME_CONCLUIDO = 'exame_concluido',
  RESULTADO_DISPONIVEL = 'resultado_disponivel',
  FINALIZADO = 'finalizado',
  CANCELADO = 'cancelado',
}

@Entity('ciclo_atendimento')
export class CicloAtendimento {
  @PrimaryGeneratedColumn({ name: 'id_ciclo' })
  id: number;

  @ManyToOne(() => Paciente, { nullable: false })
  @JoinColumn({ name: 'paciente_id' })
  paciente: Paciente;

  @ManyToOne(() => Ubs, { nullable: false })
  @JoinColumn({ name: 'ubs_id' })
  ubs: Ubs;

  @ManyToOne(() => Usuario, { nullable: false })
  @JoinColumn({ name: 'usuario_responsavel_id' })
  usuarioResponsavel: Usuario;

  @Column({
    name: 'status_ciclo',
    type: 'enum',
    enum: StatusCiclo,
    default: StatusCiclo.EXAME_AGENDADO,
  })
  status: StatusCiclo;

  @CreateDateColumn({ name: 'data_inicio' })
  dataInicio: Date;

  @Column({ name: 'data_ultima_atualizacao', type: 'datetime' })
  dataUltimaAtualizacao: Date;

  @Column({ name: 'data_fim', type: 'datetime', nullable: true })
  dataFim: Date | null;
}
