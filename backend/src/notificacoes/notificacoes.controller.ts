import { Controller, Get, ParseIntPipe, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequestUser } from '../auth/request-user.type';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PerfilUsuario } from '../usuarios/usuario.entity';
import { StatusEnvio } from './notificacao.entity';
import { NotificacoesService } from './notificacoes.service';

type RequestComUsuario = Request & { user: RequestUser };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN, PerfilUsuario.ATENDENTE)
@Controller('notificacoes')
export class NotificacoesController {
  constructor(private readonly notificacoesService: NotificacoesService) {}

  @Get()
  listar(
    @Req() req: RequestComUsuario,
    @Query('statusEnvio') statusEnvio?: StatusEnvio,
    @Query('exameId', new ParseIntPipe({ optional: true })) exameId?: number,
    @Query('pacienteId', new ParseIntPipe({ optional: true })) pacienteId?: number,
    @Query('busca') busca?: string,
  ) {
    return this.notificacoesService.listar(req.user, {
      statusEnvio,
      exameId,
      pacienteId,
      busca,
    });
  }
}
