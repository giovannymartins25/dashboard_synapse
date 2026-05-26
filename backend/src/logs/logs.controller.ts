import { Controller, Get, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PerfilUsuario } from '../usuarios/usuario.entity';
import { LogsService } from './logs.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN)
@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Get()
  listar(
    @Query('usuarioId', new ParseIntPipe({ optional: true })) usuarioId?: number,
    @Query('pacienteId', new ParseIntPipe({ optional: true })) pacienteId?: number,
    @Query('cicloId', new ParseIntPipe({ optional: true })) cicloId?: number,
    @Query('acao') acao?: string,
    @Query('busca') busca?: string,
  ) {
    return this.logsService.listar({ usuarioId, pacienteId, cicloId, acao, busca });
  }
}
