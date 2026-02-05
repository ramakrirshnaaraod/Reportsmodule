import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import { ColDef, GridOptions, GridReadyEvent } from 'ag-grid-community';
import { ColumnConfiguration } from '../../../core/models/report.model';

@Component({
  selector: 'app-report-table',
  templateUrl: './report-table.component.html',
  styleUrls: ['./report-table.component.scss']
})
export class ReportTableComponent implements OnInit {
  @ViewChild(AgGridAngular) agGrid!: AgGridAngular;
  
  @Input() data: any[] = [];
  @Input() columns: ColumnConfiguration[] = [];
  @Input() showFilters: boolean = true;
  @Input() showPagination: boolean = true;
  @Input() pageSize: number = 50;

  columnDefs: ColDef[] = [];
  gridOptions: GridOptions = {};
  totalRow: any = {};

  ngOnInit() {
    this.setupGrid();
  }

  setupGrid() {
    // Convert column configuration to AG-Grid column definitions
    this.columnDefs = this.columns
      .filter(col => col.isVisible)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(col => {
        const colDef: ColDef = {
          field: col.columnName,
          headerName: col.displayName,
          sortable: col.isSortable,
          filter: col.isFilterable,
          width: this.parseWidth(col.width),
          cellStyle: {
            fontFamily: col.fontFamily,
            fontSize: col.fontSize,
            fontWeight: col.fontWeight,
            backgroundColor: col.backgroundColor,
            color: col.textColor,
            textAlign: col.alignment
          }
        };

        // Add value formatter for special formats
        if (col.format) {
          colDef.valueFormatter = (params) => this.formatValue(params.value, col.format!, col.dataType);
        }

        // Add aggregation for totals
        if (col.hasTotal && col.totalType) {
          colDef.aggFunc = col.totalType.toLowerCase();
        }

        return colDef;
      });

    // Grid options
    this.gridOptions = {
      defaultColDef: {
        resizable: true,
        sortable: true,
        filter: true
      },
      pagination: this.showPagination,
      paginationPageSize: this.pageSize,
      enableRangeSelection: true,
      animateRows: true,
      rowSelection: 'multiple',
      suppressRowClickSelection: true,
      groupIncludeFooter: true,
      groupIncludeTotalFooter: true
    };

    // Calculate totals
    this.calculateTotals();
  }

  formatValue(value: any, format: string, dataType: string): string {
    if (value === null || value === undefined) return '';

    switch (dataType.toLowerCase()) {
      case 'date':
      case 'datetime':
        return new Date(value).toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: '2-digit', 
          day: '2-digit' 
        });
      
      case 'number':
      case 'decimal':
        if (format === 'currency') {
          return new Intl.NumberFormat('en-US', { 
            style: 'currency', 
            currency: 'USD' 
          }).format(value);
        } else if (format === 'percent') {
          return `${(value * 100).toFixed(2)}%`;
        } else {
          return new Intl.NumberFormat('en-US', { 
            minimumFractionDigits: 2,
            maximumFractionDigits: 2 
          }).format(value);
        }
      
      default:
        return value.toString();
    }
  }

  parseWidth(width: string): number | undefined {
    if (width === 'auto') return undefined;
    return parseInt(width.replace('px', ''));
  }

  calculateTotals() {
    this.totalRow = {};
    
    const numericColumns = this.columns.filter(col => 
      col.hasTotal && (col.dataType === 'number' || col.dataType === 'decimal')
    );

    numericColumns.forEach(col => {
      const values = this.data.map(row => parseFloat(row[col.columnName]) || 0);
      
      switch (col.totalType) {
        case 'SUM':
          this.totalRow[col.columnName] = values.reduce((a, b) => a + b, 0);
          break;
        case 'AVG':
          this.totalRow[col.columnName] = values.reduce((a, b) => a + b, 0) / values.length;
          break;
        case 'COUNT':
          this.totalRow[col.columnName] = values.length;
          break;
        case 'MIN':
          this.totalRow[col.columnName] = Math.min(...values);
          break;
        case 'MAX':
          this.totalRow[col.columnName] = Math.max(...values);
          break;
      }
    });
  }

  onGridReady(params: GridReadyEvent) {
    params.api.sizeColumnsToFit();
  }

  exportToExcel() {
    this.agGrid.api.exportDataAsExcel({
      fileName: 'report-export.xlsx'
    });
  }

  exportToCSV() {
    this.agGrid.api.exportDataAsCsv({
      fileName: 'report-export.csv'
    });
  }
}