import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RequestUser, resolverUbsEscopo } from '../auth/request-user.type';
import { Paciente } from '../pacientes/paciente.entity';
import { Ubs } from '../ubs/ubs.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { FilaUbs, StatusFila } from './fila.entity';

@Injectable()
export class FilaService {
  constructor(
    @InjectRepository(FilaUbs)
    private readonly filaRepository: Repository<FilaUbs>,

    @InjectRepository(Paciente)
    private readonly pacientesRepository: Repository<Paciente>,

    @InjectRepository(Ubs)
    private readonly ubsRepository: Repository<Ubs>,

    @InjectRepository(Usuario)
    private readonly usuariosRepository: Repository<Usuario>,
  ) {}

  listar(usuario: RequestUser, ubsId?: number, status?: StatusFila) {
    const escopoUbsId = resolverUbsEscopo(usuario, ubsId);

    return this.filaRepository.find({
      where: {
        ...(escopoUbsId ? { ubs: { id: escopoUbsId } } : {}),
        ...(status ? { status } : {}),
      },
      relations: {
        paciente: true,
        ubs: true,
        criadoPor: true,
      },
      order: { dataEntrada: 'ASC' },
    });
  }

  async criar(dados: { pacienteId: number; ubsId: number; usuario: RequestUser }) {
    const ubsId = resolverUbsEscopo(dados.usuario, dados.ubsId);

    if (!ubsId) {
      throw new BadRequestException('Informe a UBS da fila.');
    }

    const paciente = await this.buscarPacienteAtivo(dados.pacienteId, ubsId);
    const ubs = await this.buscarUbsAtiva(ubsId);
    const usuario = await this.buscarUsuarioAtivo(dados.usuario.id);

    const jaEstaNaFila = await this.filaRepository.findOne({
      where: [
        {
          paciente: { id: paciente.id },
          status: StatusFila.AGUARDANDO,
        },
        {
          paciente: { id: paciente.id },
          status: StatusFila.EM_ATENDIMENTO,
        },
      ],
    });

    if (jaEstaNaFila) {
      throw new BadRequestException('Paciente já está na fila.');
    }

    const entrada = this.filaRepository.create({
      paciente,
      ubs,
      criadoPor: usuario,
      status: StatusFila.AGUARDANDO,
      dataChamada: null,
      dataSaida: null,
    });

    return this.filaRepository.save(entrada);
  }

  async chamar(usuario: RequestUser, id: number) {
    const entrada = await this.buscarEntrada(usuario, id);

    if (entrada.status !== StatusFila.AGUARDANDO) {
      throw new BadRequestException('Somente pacientes aguardando podem ser chamados.');
    }

    entrada.status = StatusFila.EM_ATENDIMENTO;
    entrada.dataChamada = new Date();

    return this.filaRepository.save(entrada);
  }

  async finalizar(usuario: RequestUser, id: number) {
    const entrada = await this.buscarEntrada(usuario, id);

    if (entrada.status !== StatusFila.EM_ATENDIMENTO) {
      throw new BadRequestException('Somente pacientes em atendimento podem ser finalizados.');
    }

    entrada.status = StatusFila.ATENDIDO;
    entrada.dataSaida = new Date();

    return this.filaRepository.save(entrada);
  }

  async cancelar(usuario: RequestUser, id: number) {
    const entrada = await this.buscarEntrada(usuario, id);

    if ([StatusFila.ATENDIDO, StatusFila.CANCELADO].includes(entrada.status)) {
      throw new BadRequestException('Esta entrada da fila já foi encerrada.');
    }

    entrada.status = StatusFila.CANCELADO;
    entrada.dataSaida = new Date();

    return this.filaRepository.save(entrada);
  }

  private async buscarEntrada(usuario: RequestUser, id: number) {
    const query = this.filaRepository
      .createQueryBuilder('fila')
      .leftJoinAndSelect('fila.paciente', 'paciente')
      .leftJoinAndSelect('fila.ubs', 'ubs')
      .leftJoinAndSelect('fila.criadoPor', 'criadoPor')
      .where('fila.id = :id', { id });

    const ubsId = resolverUbsEscopo(usuario);
    if (ubsId) {
      query.andWhere('ubs.id = :ubsId', { ubsId });
    }

    const entrada = await query.getOne();

    if (!entrada) {
      throw new NotFoundException('Entrada da fila não encontrada.');
    }

    return entrada;
  }

  private async buscarPacienteAtivo(id: number, ubsId: number) {
    const paciente = await this.pacientesRepository.findOne({
      where: { id, ativo: true, ubs: { id: ubsId } },
    });

    if (!paciente) {
      throw new NotFoundException('Paciente ativo não encontrado.');
    }

    return paciente;
  }

  private async buscarUbsAtiva(id: number) {
    const ubs = await this.ubsRepository.findOne({
      where: { id, ativa: true },
    });

    if (!ubs) {
      throw new NotFoundException('UBS ativa não encontrada.');
    }

    return ubs;
  }

  private async buscarUsuarioAtivo(id: number) {
    const usuario = await this.usuariosRepository.findOne({
      where: { id, ativo: true },
    });

    if (!usuario) {
      throw new NotFoundException('Usuário ativo não encontrado.');
    }

    return usuario;
  }
}
