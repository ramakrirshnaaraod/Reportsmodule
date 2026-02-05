import { Component, Input, OnInit } from '@angular/core';
import { PivotConfiguration } from '../../../core/models/report.model';

interface PivotCell {
  value: any;
  count: number;
}

@Component({
  selector: 'app-report-pivot',
  templateUrl: './report-pivot.component.html',
  styleUrls: ['./report-pivot.component.scss']
})
export class ReportPivotComponent implements OnInit {
  @Input() data: any[] = [];
  @Input() pivotConfig!: PivotConfiguration;

  pivotData: Map<string, Map<string, PivotCell>> = new Map();
  rowHeaders: string[] = [];
  columnHeaders: string[] = [];
  rowTotals: Map<string, number> = new Map();
  columnTotals: Map<string, number> = new Map();
  grandTotal: number = 0;

  ngOnInit() {
    this.buildPivotTable();
  }

  buildPivotTable() {
    if (!this.data || !this.pivotConfig) return;

    // Initialize pivot structure
    this.pivotData = new Map();
    const rowHeadersSet = new Set<string>();
    const columnHeadersSet = new Set<string>();

    // Build pivot data
    this.data.forEach(row => {
      // Get row key
      const rowKey = this.pivotConfig.rowFields
        .map(field => row[field])
        .join(' | ');
      rowHeadersSet.add(rowKey);

      // Get column key
      const colKey = this.pivotConfig.columnFields.length > 0
        ? this.pivotConfig.columnFields.map(field => row[field]).join(' | ')
        : 'Total';
      columnHeadersSet.add(colKey);

      // Initialize row if not exists
      if (!this.pivotData.has(rowKey)) {
        this.pivotData.set(rowKey, new Map());
      }

      // Calculate values
      this.pivotConfig.valueFields.forEach(valueField => {
        const value = parseFloat(row[valueField.field]) || 0;
        
        const rowMap = this.pivotData.get(rowKey)!;
        const cellKey = `${colKey}|${valueField.field}`;
        
        if (!rowMap.has(cellKey)) {
          rowMap.set(cellKey, { value: 0, count: 0 });
        }

        const cell = rowMap.get(cellKey)!;
        
        switch (valueField.aggregation) {
          case 'SUM':
            cell.value += value;
            break;
          case 'AVG':
            cell.value += value;
            cell.count++;
            break;
          case 'COUNT':
            cell.count++;
            break;
          case 'MIN':
            cell.value = cell.count === 0 ? value : Math.min(cell.value, value);
            cell.count++;
            break;
          case 'MAX':
            cell.value = cell.count === 0 ? value : Math.max(cell.value, value);
            cell.count++;
            break;
        }
      });
    });

    // Finalize AVG calculations
    this.pivotData.forEach(rowMap => {
      rowMap.forEach((cell, key) => {
        const valueField = this.pivotConfig.valueFields.find(vf => 
          key.endsWith(`|${vf.field}`)
        );
        if (valueField?.aggregation === 'AVG' && cell.count > 0) {
          cell.value = cell.value / cell.count;
        }
        if (valueField?.aggregation === 'COUNT') {
          cell.value = cell.count;
        }
      });
    });

    this.rowHeaders = Array.from(rowHeadersSet);
    this.columnHeaders = Array.from(columnHeadersSet);

    // Calculate totals
    if (this.pivotConfig.showRowTotals) {
      this.calculateRowTotals();
    }
    if (this.pivotConfig.showColumnTotals) {
      this.calculateColumnTotals();
    }
    if (this.pivotConfig.showGrandTotal) {
      this.calculateGrandTotal();
    }
  }

  getCellValue(rowKey: string, colKey: string, valueField: string): any {
    const rowMap = this.pivotData.get(rowKey);
    if (!rowMap) return 0;

    const cellKey = `${colKey}|${valueField}`;
    const cell = rowMap.get(cellKey);
    
    return cell ? cell.value : 0;
  }

  calculateRowTotals() {
    this.rowHeaders.forEach(rowKey => {
      let total = 0;
      this.columnHeaders.forEach(colKey => {
        this.pivotConfig.valueFields.forEach(valueField => {
          total += this.getCellValue(rowKey, colKey, valueField.field);
        });
      });
      this.rowTotals.set(rowKey, total);
    });
  }

  calculateColumnTotals() {
    this.columnHeaders.forEach(colKey => {
      let total = 0;
      this.rowHeaders.forEach(rowKey => {
        this.pivotConfig.valueFields.forEach(valueField => {
          total += this.getCellValue(rowKey, colKey, valueField.field);
        });
      });
      this.columnTotals.set(colKey, total);
    });
  }

  calculateGrandTotal() {
    this.grandTotal = 0;
    this.rowHeaders.forEach(rowKey => {
      this.columnHeaders.forEach(colKey => {
        this.pivotConfig.valueFields.forEach(valueField => {
          this.grandTotal += this.getCellValue(rowKey, colKey, valueField.field);
        });
      });
    });
  }

  formatNumber(value: number): string {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  }
}