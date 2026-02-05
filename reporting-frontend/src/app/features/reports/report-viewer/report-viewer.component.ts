import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReportService } from '../../../core/services/report.service';
import { Report, ReportData, ReportParameter } from '../../../core/models/report.model';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-report-viewer',
  templateUrl: './report-viewer.component.html',
  styleUrls: ['./report-viewer.component.scss']
})
export class ReportViewerComponent implements OnInit {
  reportId!: number;
  report?: Report;
  reportData?: ReportData;
  parameters: ReportParameter[] = [];
  parameterValues: any = {};
  loading: boolean = false;
  showParameterPanel: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private reportService: ReportService,
    private dialog: MatDialog
  ) {}

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.reportId = +params['id'];
      this.loadReport();
      this.loadParameters();
    });
  }

  loadReport() {
    this.loading = true;
    this.reportService.getReportData(this.reportId, this.parameterValues)
      .subscribe({
        next: (data) => {
          this.reportData = data;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading report:', error);
          this.loading = false;
        }
      });
  }

  loadParameters() {
    this.reportService.getReportParameters(this.reportId)
      .subscribe({
        next: (params) => {
          this.parameters = params;
          // Set default values
          params.forEach(param => {
            if (param.defaultValue) {
              this.parameterValues[param.parameterName] = param.defaultValue;
            }
          });
        },
        error: (error) => {
          console.error('Error loading parameters:', error);
        }
      });
  }

  applyParameters() {
    this.loadReport();
  }

  resetParameters() {
    this.parameterValues = {};
    this.parameters.forEach(param => {
      if (param.defaultValue) {
        this.parameterValues[param.parameterName] = param.defaultValue;
      }
    });
  }

  exportReport(format: string) {
    this.reportService.exportReport(this.reportId, format, this.parameterValues)
      .subscribe({
        next: (blob) => {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `report-${this.reportId}.${format}`;
          link.click();
          window.URL.revokeObjectURL(url);
        },
        error: (error) => {
          console.error('Export error:', error);
        }
      });
  }

  toggleParameterPanel() {
    this.showParameterPanel = !this.showParameterPanel;
  }
}