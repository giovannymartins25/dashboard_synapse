import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Ubs } from '../ubs/ubs.entity';

export enum PerfilUsuario {
  ADMIN = 'ADMIN',
  ATENDENTE = 'ATENDENTE',
}

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn({ name: 'id_usuario' })
  id: number;

  @Column()
  nome: string;

  @Column({ unique: true })
  email: string;

  @Column({ name: 'senha_hash' })
  senhaHash: string;

  @Column({ type: 'enum', enum: PerfilUsuario })
  perfil: PerfilUsuario;

  @ManyToOne(() => Ubs, (ubs) => ubs.usuarios, { nullable: true })
  @JoinColumn({ name: 'ubs_id' })
  ubs: Ubs | null;

  @Column({ default: true })
  ativo: boolean;

  @CreateDateColumn({ name: 'criado_em' })
  criadoEm: Date;
}
