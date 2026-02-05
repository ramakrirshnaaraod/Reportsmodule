import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ColumnConfiguration } from '../models/report.model';

@Injectable({
  providedIn: 'root'
})
export class ExportService {

  /**
   * Export data to Excel
   */
  exportToExcel(data: any[], columns: ColumnConfiguration[], fileName: string = 'report') {
    // Prepare worksheet data
    const wsData: any[] = [];
    
    // Add headers
    const headers = columns
      .filter(col => col.isVisible)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(col => col.displayName);
    wsData.push(headers);

    // Add data rows
    data.forEach(row => {
      const rowData = columns
        .filter(col => col.isVisible)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(col => this.formatCellValue(row[col.columnName], col));
      wsData.push(rowData);
    });

    // Calculate totals
    const totalsRow = ['TOTAL'];
    columns
      .filter(col => col.isVisible)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .forEach((col, index) => {
        if (index === 0) return; // Skip first column (already has "TOTAL")
        
        if (col.hasTotal) {
          const values = data.map(row => parseFloat(row[col.columnName]) || 0);
          let total = 0;
          
          switch (col.totalType) {
            case 'SUM':
              total = values.reduce((a, b) => a + b, 0);
              break;
            case 'AVG':
              total = values.reduce((a, b) => a + b, 0) / values.length;
              break;
            case 'COUNT':
              total = values.length;
              break;
            case 'MIN':
              total = Math.min(...values);
              break;
            case 'MAX':
              total = Math.max(...values);
              break;
          }
          totalsRow.push(total.toFixed(2));
        } else {
          totalsRow.push('');
        }
      });
    
    if (columns.some(col => col.hasTotal)) {
      wsData.push(totalsRow);
    }

    // Create workbook and worksheet
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(wsData);

    // Set column widths
    const colWidths = columns
      .filter(col => col.isVisible)
      .map(col => ({ wch: this.parseWidth(col.width) / 8 })); // Approximate conversion
    ws['!cols'] = colWidths;

    // Add styling to headers (Excel styling is limited in xlsx library)
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_col(C) + '1';
      if (!ws[address]) continue;
      ws[address].s = {
        font: { bold: true },
        fill: { fgColor: { rgb: 'CCCCCC' } },
        alignment: { horizontal: 'center' }
      };
    }

    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  }

  /**
   * Export data to CSV
   */
  exportToCSV(data: any[], columns: ColumnConfiguration[], fileName: string = 'report') {
    const csvData: string[] = [];
    
    // Add headers
    const headers = columns
      .filter(col => col.isVisible)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(col => this.escapeCsvValue(col.displayName));
    csvData.push(headers.join(','));

    // Add data rows
    data.forEach(row => {
      const rowData = columns
        .filter(col => col.isVisible)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(col => this.escapeCsvValue(this.formatCellValue(row[col.columnName], col)));
      csvData.push(rowData.join(','));
    });

    // Create and download file
    const blob = new Blob([csvData.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${fileName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  /**
   * Export data to PDF
   */
  exportToPDF(
    data: any[], 
    columns: ColumnConfiguration[], 
    reportTitle: string = 'Report',
    fileName: string = 'report'
  ) {
    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation
    
    // Add title
    doc.setFontSize(16);
    doc.text(reportTitle, 14, 15);
    
    // Add date
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22);

    // Prepare table data
    const visibleColumns = columns
      .filter(col => col.isVisible)
      .sort((a, b) => a.displayOrder - b.displayOrder);

    const headers = visibleColumns.map(col => col.displayName);
    
    const body = data.map(row => 
      visibleColumns.map(col => this.formatCellValue(row[col.columnName], col))
    );

    // Calculate totals
    const hasAnyTotal = columns.some(col => col.hasTotal);
    if (hasAnyTotal) {
      const totalsRow = visibleColumns.map((col, index) => {
        if (index === 0) return 'TOTAL';
        
        if (col.hasTotal) {
          const values = data.map(row => parseFloat(row[col.columnName]) || 0);
          let total = 0;
          
          switch (col.totalType) {
            case 'SUM':
              total = values.reduce((a, b) => a + b, 0);
              break;
            case 'AVG':
              total = values.reduce((a, b) => a + b, 0) / values.length;
              break;
            case 'COUNT':
              total = values.length;
              break;
            case 'MIN':
              total = Math.min(...values);
              break;
            case 'MAX':
              total = Math.max(...values);
              break;
          }
          return total.toFixed(2);
        }
        return '';
      });
      body.push(totalsRow);
    }

    // Generate table
    autoTable(doc, {
      head: [headers],
      body: body,
      startY: 28,
      styles: {
        fontSize: 8,
        cellPadding: 2
      },
      headStyles: {
        fillColor: [52, 152, 219],
        textColor: 255,
        fontStyle: 'bold'
      },
      alternateRowStyles: {
        fillColor: [240, 240, 240]
      },
      columnStyles: visibleColumns.reduce((acc, col, index) => {
        acc[index] = {
          halign: col.alignment as any,
          cellWidth: this.parseWidth(col.width) / 4 // Approximate conversion to mm
        };
        return acc;
      }, {} as any),
      didParseCell: (data) => {
        // Style total row
        if (hasAnyTotal && data.row.index === body.length - 1) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [220, 220, 220];
        }
      }
    });

    // Add page numbers
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(
        `Page ${i} of ${pageCount}`,
        doc.internal.pageSize.getWidth() / 2,
        doc.internal.pageSize.getHeight() - 10,
        { align: 'center' }
      );
    }

    doc.save(`${fileName}.pdf`);
  }

  /**
   * Export chart as image
   */
  exportChartAsImage(canvas: HTMLCanvasElement, fileName: string = 'chart') {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName}.png`;
      link.click();
      window.URL.revokeObjectURL(url);
    });
  }

  /**
   * Helper: Format cell value based on column configuration
   */
  private formatCellValue(value: any, column: ColumnConfiguration): string {
    if (value === null || value === undefined) return '';

    switch (column.dataType.toLowerCase()) {
      case 'date':
      case 'datetime':
        return new Date(value).toLocaleDateString('en-US');
      
      case 'number':
      case 'decimal':
        const numValue = parseFloat(value);
        if (isNaN(numValue)) return '';
        
        if (column.format === 'currency') {
          return new Intl.NumberFormat('en-US', { 
            style: 'currency', 
            currency: 'USD' 
          }).format(numValue);
        } else if (column.format === 'percent') {
          return `${(numValue * 100).toFixed(2)}%`;
        } else {
          return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }).format(numValue);
        }
      
      default:
        return value.toString();
    }
  }

  /**
   * Helper: Escape CSV values
   */
  private escapeCsvValue(value: any): string {
    if (value === null || value === undefined) return '';
    const strValue = value.toString();
    if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n')) {
      return `"${strValue.replace(/"/g, '""')}"`;
    }
    return strValue;
  }

  /**
   * Helper: Parse width string to number
   */
  private parseWidth(width: string): number {
    if (width === 'auto') return 100;
    return parseInt(width.replace('px', '')) || 100;
  }
}