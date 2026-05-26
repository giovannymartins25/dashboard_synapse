import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequestUser } from '../auth/request-user.type';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PerfilUsuario } from '../usuarios/usuario.entity';
import { PacientesService } from './pacientes.service';

type RequestComUsuario = Request & { user: RequestUser };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN, PerfilUsuario.ATENDENTE)
@Controller('pacientes')
export class PacientesController {
  constructor(private readonly pacientesService: PacientesService) {}

  @Get()
  listar(
    @Req() req: RequestComUsuario,
    @Query('busca') busca?: string,
    @Query('ubsId', new ParseIntPipe({ optional: true })) ubsId?: number,
    @Query('incluirInativos') incluirInativos?: string,
  ) {
    return this.pacientesService.listar(req.user, {
      busca,
      ubsId,
      incluirInativos: incluirInativos === 'true',
    });
  }

  @Get(':id')
  buscarPorId(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.pacientesService.buscarPorId(req.user, id);
  }

  @Post()
  criar(
    @Req() req: RequestComUsuario,
    @Body()
    body: {
      nome: string;
      cpf: string;
      dataNascimento: string;
      telefone?: string;
      email?: string;
      endereco?: string;
      ubsId?: number;
    },
  ) {
    return this.pacientesService.criar(req.user, body);
  }

  @Patch(':id')
  atualizar(
    @Req() req: RequestComUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      nome?: string;
      cpf?: string;
      dataNascimento?: string;
      telefone?: string;
      email?: string;
      endereco?: string;
      ubsId?: number;
    },
  ) {
    return this.pacientesService.atualizar(req.user, id, body);
  }

  @Patch(':id/desativar')
  desativar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.pacientesService.alterarStatus(req.user, id, false);
  }

  @Patch(':id/reativar')
  reativar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.pacientesService.alterarStatus(req.user, id, true);
  }
}
