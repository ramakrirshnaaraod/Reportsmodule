import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTableDataSource } from '@angular/material/table';
import { UserService } from '../../../core/services/user.service';
import { UserDialogComponent } from './user-dialog/user-dialog.component';

export interface User {
  userId: number;
  username: string;
  email: string;
  fullName: string;
  roles: string[];
  isActive: boolean;
  createdDate: Date;
  lastLoginDate?: Date;
}

@Component({
  selector: 'app-user-management',
  templateUrl: './user-management.component.html',
  styleUrls: ['./user-management.component.scss']
})
export class UserManagementComponent implements OnInit {
  displayedColumns: string[] = ['userId', 'username', 'fullName', 'email', 'roles', 'isActive', 'lastLoginDate', 'actions'];
  dataSource = new MatTableDataSource<User>();
  
  loading: boolean = false;
  roles: any[] = [];

  constructor(
    private userService: UserService,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.loadUsers();
    this.loadRoles();
  }

  loadUsers() {
    this.loading = true;
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.dataSource.data = users;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.loading = false;
      }
    });
  }

  loadRoles() {
    this.userService.getRoles().subscribe({
      next: (roles) => {
        this.roles = roles;
      },
      error: (error) => {
        console.error('Error loading roles:', error);
      }
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  openUserDialog(user?: User) {
    const dialogRef = this.dialog.open(UserDialogComponent, {
      width: '600px',
      data: {
        user: user ? { ...user } : null,
        roles: this.roles
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (result.userId) {
          this.updateUser(result);
        } else {
          this.createUser(result);
        }
      }
    });
  }

  createUser(user: User) {
    this.userService.createUser(user).subscribe({
      next: () => {
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error creating user:', error);
      }
    });
  }

  updateUser(user: User) {
    this.userService.updateUser(user.userId, user).subscribe({
      next: () => {
        this.loadUsers();
      },
      error: (error) => {
        console.error('Error updating user:', error);
      }
    });
  }

  toggleUserStatus(user: User) {
    this.userService.toggleUserStatus(user.userId).subscribe({
      next: () => {
        user.isActive = !user.isActive;
      },
      error: (error) => {
        console.error('Error toggling user status:', error);
      }
    });
  }

  deleteUser(user: User) {
    if (confirm(`Are you sure you want to delete user ${user.username}?`)) {
      this.userService.deleteUser(user.userId).subscribe({
        next: () => {
          this.loadUsers();
        },
        error: (error) => {
          console.error('Error deleting user:', error);
        }
      });
    }
  }

  resetPassword(user: User) {
    if (confirm(`Reset password for user ${user.username}?`)) {
      this.userService.resetPassword(user.userId).subscribe({
        next: (response) => {
          alert(`Password reset. Temporary password: ${response.tempPassword}`);
        },
        error: (error) => {
          console.error('Error resetting password:', error);
        }
      });
    }
  }
}