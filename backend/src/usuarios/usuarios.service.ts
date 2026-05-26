import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Not, Repository } from 'typeorm';
import { Ubs } from '../ubs/ubs.entity';
import { PerfilUsuario, Usuario } from './usuario.entity';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,

    @InjectRepository(Ubs)
    private readonly ubsRepository: Repository<Ubs>,
  ) {}

  buscarPorEmail(email: string) {
    return this.usuariosRepository.findOne({
      where: { email: email.trim().toLowerCase() },
      relations: { ubs: true },
    });
  }

  buscarPorId(id: number) {
    return this.usuariosRepository.findOne({
      where: { id },
      relations: { ubs: true },
    });
  }

  listarAtendentes(filtros: {
    busca?: string;
    ubsId?: number;
    incluirInativos?: boolean;
  }) {
    const query = this.usuariosRepository
      .createQueryBuilder('usuario')
      .leftJoinAndSelect('usuario.ubs', 'ubs')
      .where('usuario.perfil = :perfil', { perfil: PerfilUsuario.ATENDENTE })
      .orderBy('usuario.nome', 'ASC');

    if (!filtros.incluirInativos) {
      query.andWhere('usuario.ativo = true');
    }

    if (filtros.ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId: filtros.ubsId });
    }

    if (filtros.busca) {
      query.andWhere(
        '(usuario.nome LIKE :busca OR usuario.email LIKE :busca OR ubs.nome LIKE :busca)',
        { busca: `%${filtros.busca}%` },
      );
    }

    return query.getMany();
  }

  async criarAtendente(dados: {
    nome: string;
    email: string;
    senha: string;
    ubsId: number;
  }) {
    const email = dados.email.trim().toLowerCase();

    const emailJaExiste = await this.buscarPorEmail(email);

    if (emailJaExiste) {
      throw new BadRequestException('Já existe usuário com este e-mail.');
    }

    const ubs = await this.ubsRepository.findOne({
      where: { id: dados.ubsId },
    });

    if (!ubs) {
      throw new NotFoundException('UBS não encontrada.');
    }

    const senhaHash = await bcrypt.hash(dados.senha, 10);

    const usuario = this.usuariosRepository.create({
      nome: dados.nome,
      email,
      senhaHash,
      perfil: PerfilUsuario.ATENDENTE,
      ubs,
      ativo: true,
    });

    const salvo = await this.usuariosRepository.save(usuario);

    return {
      id: salvo.id,
      nome: salvo.nome,
      email: salvo.email,
      perfil: salvo.perfil,
      ubs: salvo.ubs,
      ativo: salvo.ativo,
      criadoEm: salvo.criadoEm,
    };
  }

  async alterarStatus(id: number, ativo: boolean) {
    const usuario = await this.buscarPorId(id);

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (usuario.perfil !== PerfilUsuario.ATENDENTE) {
      throw new BadRequestException('Somente atendentes podem ser ativados ou desativados por aqui.');
    }

    usuario.ativo = ativo;
    const salvo = await this.usuariosRepository.save(usuario);

    return {
      id: salvo.id,
      nome: salvo.nome,
      email: salvo.email,
      perfil: salvo.perfil,
      ubs: salvo.ubs,
      ativo: salvo.ativo,
      criadoEm: salvo.criadoEm,
    };
  }

  async atualizarAtendente(
    id: number,
    dados: {
      nome?: string;
      email?: string;
      senha?: string;
      ubsId?: number;
      ativo?: boolean;
    },
  ) {
    const usuario = await this.buscarPorId(id);

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (usuario.perfil !== PerfilUsuario.ATENDENTE) {
      throw new BadRequestException('Somente atendentes podem ser editados por aqui.');
    }

    if (dados.nome !== undefined) {
      usuario.nome = dados.nome;
    }

    if (dados.email !== undefined) {
      const email = dados.email.trim().toLowerCase();
      const emailJaExiste = await this.usuariosRepository.findOne({
        where: { email, id: Not(id) },
      });

      if (emailJaExiste) {
        throw new BadRequestException('Já existe usuário com este e-mail.');
      }

      usuario.email = email;
    }

    if (dados.senha !== undefined) {
      usuario.senhaHash = await bcrypt.hash(dados.senha, 10);
    }

    if (dados.ubsId !== undefined) {
      const ubs = await this.ubsRepository.findOne({
        where: { id: dados.ubsId },
      });

      if (!ubs) {
        throw new NotFoundException('UBS não encontrada.');
      }

      usuario.ubs = ubs;
    }

    if (dados.ativo !== undefined) {
      usuario.ativo = dados.ativo;
    }

    const salvo = await this.usuariosRepository.save(usuario);

    return {
      id: salvo.id,
      nome: salvo.nome,
      email: salvo.email,
      perfil: salvo.perfil,
      ubs: salvo.ubs,
      ativo: salvo.ativo,
      criadoEm: salvo.criadoEm,
    };
  }
}
