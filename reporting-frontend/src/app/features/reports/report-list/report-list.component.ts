import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ReportService } from '../../../core/services/report.service';
import { Report } from '../../../core/models/report.model';

@Component({
  selector: 'app-report-list',
  templateUrl: './report-list.component.html',
  styleUrls: ['./report-list.component.scss']
})
export class ReportListComponent implements OnInit {
  reports: Report[] = [];
  filteredReports: Report[] = [];
  loading: boolean = false;
  
  searchText: string = '';
  selectedCategory: string = '';
  selectedType: string = '';
  showFavoritesOnly: boolean = false;

  reportTypes = ['Table', 'Chart', 'Pivot', 'Dashboard'];
  categories: string[] = [];

  constructor(
    private reportService: ReportService,
    private router: Router
  ) {}

  ngOnInit() {
    this.loadReports();
  }

  loadReports() {
    this.loading = true;
    this.reportService.getReports().subscribe({
      next: (reports) => {
        this.reports = reports;
        this.filteredReports = reports;
        
        // Extract unique categories
        this.categories = [...new Set(reports.map(r => r.categoryName || 'Uncategorized'))];
        
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading reports:', error);
        this.loading = false;
      }
    });
  }

  applyFilters() {
    this.filteredReports = this.reports.filter(report => {
      let matchesSearch = true;
      let matchesCategory = true;
      let matchesType = true;
      let matchesFavorite = true;

      if (this.searchText) {
        const search = this.searchText.toLowerCase();
        matchesSearch = report.reportName.toLowerCase().includes(search) ||
                       (report.reportDescription?.toLowerCase().includes(search) || false);
      }

      if (this.selectedCategory) {
        matchesCategory = report.categoryName === this.selectedCategory;
      }

      if (this.selectedType) {
        matchesType = report.reportType === this.selectedType;
      }

      if (this.showFavoritesOnly) {
        matchesFavorite = report.isFavorite;
      }

      return matchesSearch && matchesCategory && matchesType && matchesFavorite;
    });
  }

  viewReport(reportId: number) {
    this.router.navigate(['/reports', reportId]);
  }

  toggleFavorite(report: Report, event: Event) {
    event.stopPropagation();
    
    this.reportService.toggleFavorite(report.reportId).subscribe({
      next: (response) => {
        report.isFavorite = response.isFavorite;
      },
      error: (error) => {
        console.error('Error toggling favorite:', error);
      }
    });
  }

  clearFilters() {
    this.searchText = '';
    this.selectedCategory = '';
    this.selectedType = '';
    this.showFavoritesOnly = false;
    this.applyFilters();
  }
}