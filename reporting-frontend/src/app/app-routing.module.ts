import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ReportListComponent } from './features/reports/report-list/report-list.component';
import { ReportViewerComponent } from './features/reports/report-viewer/report-viewer.component';
import { UserManagementComponent } from './features/admin/user-management/user-management.component';
import { ReportAccessComponent } from './features/admin/report-access/report-access.component';
import { DataFiltersComponent } from './features/admin/data-filters/data-filters.component';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { 
    path: '', 
    canActivate: [AuthGuard],
    children: [
      { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'reports', component: ReportListComponent },
      { path: 'reports/:id', component: ReportViewerComponent },
      { 
        path: 'admin',
        children: [
          { path: 'users', component: UserManagementComponent },
          { path: 'access', component: ReportAccessComponent },
          { path: 'filters', component: DataFiltersComponent }
        ]
      }
    ]
  },
  { path: '**', redirectTo: '/dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }