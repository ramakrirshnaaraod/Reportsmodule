import { Component, OnInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { AccessControlService } from '../../../core/services/access-control.service';
import { AccessDialogComponent } from './access-dialog/access-dialog.component';

export interface ReportAccess {
  accessId: number;
  reportId: number;
  reportName: string;
  userName?: string;
  roleName?: string;
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

@Component({
  selector: 'app-report-access',
  templateUrl: './report-access.component.html',
  styleUrls: ['./report-access.component.scss']
})
export class ReportAccessComponent implements OnInit {
  displayedColumns: string[] = ['reportName', 'userName', 'roleName', 'permissions', 'actions'];
  dataSource = new MatTableDataSource<ReportAccess>();
  
  loading: boolean = false;
  reports: any[] = [];
  users: any[] = [];
  roles: any[] = [];

  constructor(
    private accessControlService: AccessControlService,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.loadAccessRules();
    this.loadMetadata();
  }

  loadAccessRules() {
    this.loading = true;
    this.accessControlService.getAccessRules().subscribe({
      next: (rules) => {
        this.dataSource.data = rules;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading access rules:', error);
        this.loading = false;
      }
    });
  }

  loadMetadata() {
    this.accessControlService.getReports().subscribe(reports => this.reports = reports);
    this.accessControlService.getUsers().subscribe(users => this.users = users);
    this.accessControlService.getRoles().subscribe(roles => this.roles = roles);
  }

  openAccessDialog(access?: ReportAccess) {
    const dialogRef = this.dialog.open(AccessDialogComponent, {
      width: '600px',
      data: {
        access: access ? { ...access } : null,
        reports: this.reports,
        users: this.users,
        roles: this.roles
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (result.accessId) {
          this.updateAccessRule(result);
        } else {
          this.createAccessRule(result);
        }
      }
    });
  }

  createAccessRule(access: ReportAccess) {
    this.accessControlService.createAccessRule(access).subscribe({
      next: () => {
        this.loadAccessRules();
      },
      error: (error) => {
        console.error('Error creating access rule:', error);
      }
    });
  }

  updateAccessRule(access: ReportAccess) {
    this.accessControlService.updateAccessRule(access.accessId, access).subscribe({
      next: () => {
        this.loadAccessRules();
      },
      error: (error) => {
        console.error('Error updating access rule:', error);
      }
    });
  }

  deleteAccessRule(access: ReportAccess) {
    if (confirm('Are you sure you want to delete this access rule?')) {
      this.accessControlService.deleteAccessRule(access.accessId).subscribe({
        next: () => {
          this.loadAccessRules();
        },
        error: (error) => {
          console.error('Error deleting access rule:', error);
        }
      });
    }
  }

  getPermissionsList(access: ReportAccess): string[] {
    const permissions: string[] = [];
    if (access.canView) permissions.push('View');
    if (access.canEdit) permissions.push('Edit');
    if (access.canDelete) permissions.push('Delete');
    if (access.canExport) permissions.push('Export');
    return permissions;
  }
}