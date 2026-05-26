import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity';

@Entity('ubs')
export class Ubs {
  @PrimaryGeneratedColumn({ name: 'id_ubs' })
  id: number;

  @Column()
  nome: string;

  @Column()
  endereco: string;

  @Column({ name: 'capacidade_diaria', default: 0 })
  capacidadeDiaria: number;

  @Column({ default: true })
  ativa: boolean;

  @OneToMany(() => Usuario, (usuario) => usuario.ubs)
  usuarios: Usuario[];
}
