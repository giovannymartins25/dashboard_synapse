import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'ciclos',
    pathMatch: 'full'
  },
  {
    path: 'ciclos',
    loadComponent: () => import('./pages/ciclos/ciclos.component').then(m => m.CiclosComponent)
  },
  {
    path: 'exames',
    loadComponent: () => import('./pages/exames/exames.component').then(m => m.ExamesComponent)
  },
  {
    path: 'whatsapp',
    loadComponent: () => import('./pages/whatsapp/whatsapp.component').then(m => m.WhatsappComponent)
  },
  {
    path: 'pacientes',
    loadComponent: () => import('./pages/pacientes/pacientes.component').then(m => m.PacientesComponent)
  },
  {
    path: 'pacientes/prontuario',
    loadComponent: () => import('./pages/prontuario/prontuario.component').then(m => m.ProntuarioComponent)
  }
];
