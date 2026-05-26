import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { RequestUser, resolverUbsEscopo } from '../auth/request-user.type';
import { Ubs } from '../ubs/ubs.entity';
import { Paciente } from './paciente.entity';

type CriarPacienteDados = {
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone?: string;
  email?: string;
  endereco?: string;
  ubsId?: number;
};

type AtualizarPacienteDados = Partial<CriarPacienteDados>;

@Injectable()
export class PacientesService {
  constructor(
    @InjectRepository(Paciente)
    private readonly pacientesRepository: Repository<Paciente>,

    @InjectRepository(Ubs)
    private readonly ubsRepository: Repository<Ubs>,
  ) {}

  listar(
    usuario: RequestUser,
    filtros: { busca?: string; ubsId?: number; incluirInativos?: boolean },
  ) {
    const query = this.pacientesRepository
      .createQueryBuilder('paciente')
      .leftJoinAndSelect('paciente.ubs', 'ubs')
      .orderBy('paciente.nome', 'ASC');

    const ubsId = resolverUbsEscopo(usuario, filtros.ubsId);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    if (!filtros.incluirInativos) {
      query.andWhere('paciente.ativo = true');
    }

    if (filtros.busca) {
      query.andWhere('(paciente.nome LIKE :busca OR paciente.cpf LIKE :busca)', {
        busca: `%${filtros.busca}%`,
      });
    }

    return query.getMany();
  }

  async buscarPorId(usuario: RequestUser, id: number) {
    const query = this.pacientesRepository
      .createQueryBuilder('paciente')
      .leftJoinAndSelect('paciente.ubs', 'ubs')
      .where('paciente.id = :id', { id });

    const ubsId = resolverUbsEscopo(usuario);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    const paciente = await query.getOne();

    if (!paciente) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    return paciente;
  }

  async criar(usuario: RequestUser, dados: CriarPacienteDados) {
    const cpf = this.limparCpf(dados.cpf);
    await this.validarCpfDisponivel(cpf);

    const ubs = await this.buscarUbs(resolverUbsEscopo(usuario, dados.ubsId));

    const paciente = this.pacientesRepository.create({
      nome: dados.nome,
      cpf,
      dataNascimento: dados.dataNascimento,
      telefone: dados.telefone ?? null,
      email: dados.email ?? null,
      endereco: dados.endereco ?? null,
      ubs,
      ativo: true,
    });

    return this.pacientesRepository.save(paciente);
  }

  async atualizar(usuario: RequestUser, id: number, dados: AtualizarPacienteDados) {
    const paciente = await this.buscarPorId(usuario, id);

    if (dados.cpf) {
      const cpf = this.limparCpf(dados.cpf);
      await this.validarCpfDisponivel(cpf, id);
      paciente.cpf = cpf;
    }

    if (dados.nome !== undefined) {
      paciente.nome = dados.nome;
    }

    if (dados.dataNascimento !== undefined) {
      paciente.dataNascimento = dados.dataNascimento;
    }

    if (dados.telefone !== undefined) {
      paciente.telefone = dados.telefone;
    }

    if (dados.email !== undefined) {
      paciente.email = dados.email;
    }

    if (dados.endereco !== undefined) {
      paciente.endereco = dados.endereco;
    }

    if (dados.ubsId !== undefined) {
      paciente.ubs = await this.buscarUbs(resolverUbsEscopo(usuario, dados.ubsId));
    }

    return this.pacientesRepository.save(paciente);
  }

  async alterarStatus(usuario: RequestUser, id: number, ativo: boolean) {
    const paciente = await this.buscarPorId(usuario, id);
    paciente.ativo = ativo;

    return this.pacientesRepository.save(paciente);
  }

  private limparCpf(cpf: string) {
    return cpf.replace(/\D/g, '');
  }

  private async validarCpfDisponivel(cpf: string, ignorarId?: number) {
    const paciente = await this.pacientesRepository.findOne({
      where: {
        cpf,
        ...(ignorarId ? { id: Not(ignorarId) } : {}),
      },
    });

    if (paciente) {
      throw new BadRequestException('Já existe paciente com este CPF.');
    }
  }

  private async buscarUbs(ubsId?: number) {
    if (!ubsId) {
      return null;
    }

    const ubs = await this.ubsRepository.findOne({
      where: { id: ubsId },
    });

    if (!ubs) {
      throw new NotFoundException('UBS não encontrada.');
    }

    return ubs;
  }
}
