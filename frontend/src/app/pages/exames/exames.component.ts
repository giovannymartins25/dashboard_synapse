import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-exames',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './exames.component.html',
  styleUrl: './exames.component.css'
})
export class ExamesComponent {}
