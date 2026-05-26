import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Exame } from '../exames/exame.entity';
import { Paciente } from '../pacientes/paciente.entity';

export enum TipoNotificacao {
  AGENDAMENTO_EXAME = 'agendamento_exame',
  LEMBRETE_3_DIAS = 'lembrete_3_dias',
  LEMBRETE_1_DIA = 'lembrete_1_dia',
  EXAME_CONCLUIDO = 'exame_concluido',
  RESULTADO_DISPONIVEL = 'resultado_disponivel',
}

export enum CanalNotificacao {
  WHATSAPP = 'whatsapp',
}

export enum StatusEnvio {
  PENDENTE = 'pendente',
  ENVIADO = 'enviado',
  ERRO = 'erro',
}

@Entity('notificacao')
export class Notificacao {
  @PrimaryGeneratedColumn({ name: 'id_notificacao' })
  id: number;

  @ManyToOne(() => Paciente, { nullable: false })
  @JoinColumn({ name: 'paciente_id' })
  paciente: Paciente;

  @ManyToOne(() => Exame, { nullable: true })
  @JoinColumn({ name: 'exame_id' })
  exame: Exame | null;

  @Column({
    name: 'tipo_notificacao',
    type: 'enum',
    enum: TipoNotificacao,
  })
  tipo: TipoNotificacao;

  @Column({ type: 'text' })
  mensagem: string;

  @Column({
    type: 'enum',
    enum: CanalNotificacao,
    default: CanalNotificacao.WHATSAPP,
  })
  canal: CanalNotificacao;

  @Column({
    name: 'status_envio',
    type: 'enum',
    enum: StatusEnvio,
    default: StatusEnvio.PENDENTE,
  })
  statusEnvio: StatusEnvio;

  @Column({ name: 'data_programada', type: 'datetime', nullable: true })
  dataProgramada: Date | null;

  @Column({ name: 'data_envio', type: 'datetime', nullable: true })
  dataEnvio: Date | null;
}
