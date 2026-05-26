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
import { StatusExame } from './exame.entity';
import { ExamesService } from './exames.service';

type RequestComUsuario = Request & { user: RequestUser };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN, PerfilUsuario.ATENDENTE)
@Controller('exames')
export class ExamesController {
  constructor(private readonly examesService: ExamesService) {}

  @Get()
  listar(
    @Req() req: RequestComUsuario,
    @Query('status') status?: StatusExame,
    @Query('busca') busca?: string,
    @Query('tipoExame') tipoExame?: string,
    @Query('ubsId', new ParseIntPipe({ optional: true })) ubsId?: number,
  ) {
    return this.examesService.listar(req.user, { status, busca, tipoExame, ubsId });
  }

  @Get(':id')
  buscarPorId(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.examesService.buscarPorId(req.user, id);
  }

  @Post()
  criar(
    @Req() req: RequestComUsuario,
    @Body()
    body: {
      pacienteId: number;
      tipoExame: string;
      ubsId?: number;
    },
  ) {
    return this.examesService.criar(req.user, body);
  }

  @Patch(':id')
  atualizar(
    @Req() req: RequestComUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      tipoExame?: string;
      localExame?: string;
      localRetiradaResultado?: string;
    },
  ) {
    return this.examesService.atualizar(req.user, id, body);
  }

  @Patch(':id/agendar')
  agendar(
    @Req() req: RequestComUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      dataAgendada: string;
      localExame?: string;
      localRetiradaResultado?: string;
    },
  ) {
    return this.examesService.agendar(req.user, id, body);
  }

  @Patch(':id/cancelar')
  cancelar(@Req() req: RequestComUsuario, @Param('id', ParseIntPipe) id: number) {
    return this.examesService.cancelar(req.user, id);
  }
}
