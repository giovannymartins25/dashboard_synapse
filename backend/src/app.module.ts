import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UbsModule } from './ubs/ubs.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { PacientesModule } from './pacientes/pacientes.module';
import { FilaModule } from './fila/fila.module';
import { LogsModule } from './logs/logs.module';
import { NotificacoesModule } from './notificacoes/notificacoes.module';
import { ExamesModule } from './exames/exames.module';
import { CiclosModule } from './ciclos/ciclos.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 3306),
        username: configService.get<string>('DB_USERNAME', 'saude_user'),
        password: configService.get<string>('DB_PASSWORD', 'saude_password'),
        database: configService.get<string>('DB_DATABASE', 'saude_inteligente'),
        autoLoadEntities: true,
        synchronize: configService.get<string>('DB_SYNCHRONIZE', 'true') === 'true',
      }),
    }),
    AuthModule,
    UsuariosModule,
    UbsModule,
    PacientesModule,
    FilaModule,
    LogsModule,
    NotificacoesModule,
    ExamesModule,
    CiclosModule,
    DashboardModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
