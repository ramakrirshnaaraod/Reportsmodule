import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { ColumnConfiguration } from '../../../core/models/report.model';

@Component({
  selector: 'app-column-configurator',
  templateUrl: './column-configurator.component.html',
  styleUrls: ['./column-configurator.component.scss']
})
export class ColumnConfiguratorComponent implements OnInit {
  @Input() columns: ColumnConfiguration[] = [];
  @Output() columnsChange = new EventEmitter<ColumnConfiguration[]>();
  @Output() saveConfiguration = new EventEmitter<ColumnConfiguration[]>();

  workingColumns: ColumnConfiguration[] = [];
  selectedColumn?: ColumnConfiguration;

  dataTypes = ['string', 'number', 'decimal', 'date', 'datetime', 'boolean'];
  alignments = ['left', 'center', 'right'];
  fontFamilies = ['Arial', 'Times New Roman', 'Courier New', 'Verdana', 'Georgia'];
  fontSizes = ['10px', '12px', '14px', '16px', '18px', '20px'];
  fontWeights = ['normal', 'bold', '500', '600', '700'];
  totalTypes = ['SUM', 'AVG', 'COUNT', 'MIN', 'MAX'];
  formats = [
    { value: '', label: 'None' },
    { value: 'currency', label: 'Currency' },
    { value: 'percent', label: 'Percentage' },
    { value: 'decimal', label: 'Decimal' }
  ];

  ngOnInit() {
    this.workingColumns = JSON.parse(JSON.stringify(this.columns));
    if (this.workingColumns.length > 0) {
      this.selectedColumn = this.workingColumns[0];
    }
  }

  drop(event: CdkDragDrop<ColumnConfiguration[]>) {
    moveItemInArray(this.workingColumns, event.previousIndex, event.currentIndex);
    this.updateDisplayOrders();
  }

  updateDisplayOrders() {
    this.workingColumns.forEach((col, index) => {
      col.displayOrder = index + 1;
    });
  }

  selectColumn(column: ColumnConfiguration) {
    this.selectedColumn = column;
  }

  toggleVisibility(column: ColumnConfiguration) {
    column.isVisible = !column.isVisible;
  }

  applyToAll(property: keyof ColumnConfiguration) {
    if (!this.selectedColumn) return;
    
    const value = this.selectedColumn[property];
    this.workingColumns.forEach(col => {
      if (col !== this.selectedColumn) {
        (col as any)[property] = value;
      }
    });
  }

  resetToDefaults() {
    this.workingColumns.forEach(col => {
      col.fontFamily = 'Arial';
      col.fontSize = '14px';
      col.fontWeight = 'normal';
      col.backgroundColor = '#FFFFFF';
      col.textColor = '#000000';
      col.alignment = 'left';
      col.width = 'auto';
    });
  }

  save() {
    this.updateDisplayOrders();
    this.saveConfiguration.emit(this.workingColumns);
  }

  cancel() {
    this.workingColumns = JSON.parse(JSON.stringify(this.columns));
    this.columnsChange.emit(this.workingColumns);
  }
}