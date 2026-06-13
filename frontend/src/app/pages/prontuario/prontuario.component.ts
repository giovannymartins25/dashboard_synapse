import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-prontuario',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './prontuario.component.html',
  styleUrl: './prontuario.component.css'
})
export class ProntuarioComponent {}
