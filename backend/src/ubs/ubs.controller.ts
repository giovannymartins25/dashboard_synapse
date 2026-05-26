import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PerfilUsuario } from '../usuarios/usuario.entity';
import { UbsService } from './ubs.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(PerfilUsuario.ADMIN)
@Controller('ubs')
export class UbsController {
  constructor(private readonly ubsService: UbsService) {}

  @Get()
  listar(@Query('busca') busca?: string, @Query('incluirInativas') incluirInativas?: string) {
    return this.ubsService.listar({
      busca,
      incluirInativas: incluirInativas === 'true',
    });
  }

  @Get(':id')
  buscarPorId(@Param('id', ParseIntPipe) id: number) {
    return this.ubsService.buscarPorId(id);
  }

  @Post()
  criar(
    @Body()
    body: {
      nome: string;
      endereco: string;
      capacidadeDiaria?: number;
    },
  ) {
    return this.ubsService.criar(body);
  }

  @Patch(':id')
  atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      nome?: string;
      endereco?: string;
      capacidadeDiaria?: number;
    },
  ) {
    return this.ubsService.atualizar(id, body);
  }

  @Patch(':id/status')
  alterarStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { ativa: boolean },
  ) {
    return this.ubsService.alterarStatus(id, body.ativa);
  }
}
