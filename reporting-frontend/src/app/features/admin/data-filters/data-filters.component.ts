import { Component, OnInit } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { DataFilterService } from '../../../core/services/data-filter.service';
import { FilterDialogComponent } from './filter-dialog/filter-dialog.component';

export interface UserDataFilter {
  filterId: number;
  userId: number;
  userName: string;
  reportId: number;
  reportName: string;
  filterColumn: string;
  filterOperator: string;
  filterValue: string;
  isActive: boolean;
}

@Component({
  selector: 'app-data-filters',
  templateUrl: './data-filters.component.html',
  styleUrls: ['./data-filters.component.scss']
})
export class DataFiltersComponent implements OnInit {
  displayedColumns: string[] = ['userName', 'reportName', 'filterColumn', 'filterOperator', 'filterValue', 'isActive', 'actions'];
  dataSource = new MatTableDataSource<UserDataFilter>();
  
  loading: boolean = false;
  users: any[] = [];
  reports: any[] = [];

  operators = [
    { value: '=', label: 'Equals' },
    { value: '!=', label: 'Not Equals' },
    { value: '>', label: 'Greater Than' },
    { value: '<', label: 'Less Than' },
    { value: '>=', label: 'Greater or Equal' },
    { value: '<=', label: 'Less or Equal' },
    { value: 'LIKE', label: 'Contains' },
    { value: 'IN', label: 'In List' },
    { value: 'NOT IN', label: 'Not In List' }
  ];

  constructor(
    private dataFilterService: DataFilterService,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.loadFilters();
    this.loadMetadata();
  }

  loadFilters() {
    this.loading = true;
    this.dataFilterService.getFilters().subscribe({
      next: (filters) => {
        this.dataSource.data = filters;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading filters:', error);
        this.loading = false;
      }
    });
  }

  loadMetadata() {
    this.dataFilterService.getUsers().subscribe(users => this.users = users);
    this.dataFilterService.getReports().subscribe(reports => this.reports = reports);
  }

  openFilterDialog(filter?: UserDataFilter) {
    const dialogRef = this.dialog.open(FilterDialogComponent, {
      width: '600px',
      data: {
        filter: filter ? { ...filter } : null,
        users: this.users,
        reports: this.reports,
        operators: this.operators
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        if (result.filterId) {
          this.updateFilter(result);
        } else {
          this.createFilter(result);
        }
      }
    });
  }

  createFilter(filter: UserDataFilter) {
    this.dataFilterService.createFilter(filter).subscribe({
      next: () => {
        this.loadFilters();
      },
      error: (error) => {
        console.error('Error creating filter:', error);
      }
    });
  }

  updateFilter(filter: UserDataFilter) {
    this.dataFilterService.updateFilter(filter.filterId, filter).subscribe({
      next: () => {
        this.loadFilters();
      },
      error: (error) => {
        console.error('Error updating filter:', error);
      }
    });
  }

  toggleFilterStatus(filter: UserDataFilter) {
    this.dataFilterService.toggleFilterStatus(filter.filterId).subscribe({
      next: () => {
        filter.isActive = !filter.isActive;
      },
      error: (error) => {
        console.error('Error toggling filter status:', error);
      }
    });
  }

  deleteFilter(filter: UserDataFilter) {
    if (confirm('Are you sure you want to delete this filter?')) {
      this.dataFilterService.deleteFilter(filter.filterId).subscribe({
        next: () => {
          this.loadFilters();
        },
        error: (error) => {
          console.error('Error deleting filter:', error);
        }
      });
    }
  }

  getOperatorLabel(value: string): string {
    return this.operators.find(op => op.value === value)?.label || value;
  }
}