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
import { Usuario } from '../usuarios/usuario.entity';

@Entity('log_acao')
export class LogAcao {
  @PrimaryGeneratedColumn({ name: 'id_log' })
  id: number;

  @ManyToOne(() => Usuario, { nullable: true })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario | null;

  @ManyToOne(() => Paciente, { nullable: true })
  @JoinColumn({ name: 'paciente_id' })
  paciente: Paciente | null;

  @ManyToOne(() => CicloAtendimento, { nullable: true })
  @JoinColumn({ name: 'ciclo_id' })
  ciclo: CicloAtendimento | null;

  @Column({ type: 'varchar', length: 80 })
  acao: string;

  @Column({ name: 'status_anterior', type: 'varchar', length: 80, nullable: true })
  statusAnterior: string | null;

  @Column({ name: 'status_novo', type: 'varchar', length: 80, nullable: true })
  statusNovo: string | null;

  @CreateDateColumn({ name: 'data_hora' })
  dataHora: Date;
}
