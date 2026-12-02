import { Routes } from '@angular/router';
import { AppComponent } from './app.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: AppComponent },
  {
    path: 'admin/inscricoes',
    loadComponent: () => import('./inscricoes-admin.component').then(m => m.InscricoesAdminComponent),
    title: 'Inscrições | Dojô Karatê Ryu Kai'
  },
  { path: '**', redirectTo: '' }
];
