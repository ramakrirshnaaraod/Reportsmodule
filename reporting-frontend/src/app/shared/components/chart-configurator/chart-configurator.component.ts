import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { ChartConfiguration } from '../../../core/models/report.model';

@Component({
  selector: 'app-chart-configurator',
  templateUrl: './chart-configurator.component.html',
  styleUrls: ['./chart-configurator.component.scss']
})
export class ChartConfiguratorComponent implements OnInit {
  @Input() chartConfig!: ChartConfiguration;
  @Input() availableColumns: string[] = [];
  @Output() saveConfiguration = new EventEmitter<ChartConfiguration>();

  workingConfig!: ChartConfiguration;

  chartTypes = [
    { value: 'Bar', label: 'Bar Chart' },
    { value: 'Line', label: 'Line Chart' },
    { value: 'Pie', label: 'Pie Chart' },
    { value: 'Doughnut', label: 'Doughnut Chart' },
    { value: 'Area', label: 'Area Chart' },
    { value: 'Scatter', label: 'Scatter Plot' },
    { value: 'Radar', label: 'Radar Chart' }
  ];

  predefinedColorSchemes = [
    {
      name: 'Default',
      colors: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40']
    },
    {
      name: 'Professional',
      colors: ['#2C3E50', '#3498DB', '#E74C3C', '#F39C12', '#1ABC9C', '#9B59B6']
    },
    {
      name: 'Pastel',
      colors: ['#FFB6C1', '#87CEEB', '#98D8C8', '#F7DC6F', '#BB8FCE', '#F8B88B']
    },
    {
      name: 'Ocean',
      colors: ['#006994', '#1292C3', '#2EB9E8', '#4FC1E9', '#67D5F0', '#7FE7F7']
    },
    {
      name: 'Earth',
      colors: ['#8B4513', '#A0522D', '#CD853F', '#DEB887', '#F4A460', '#D2691E']
    }
  ];

  ngOnInit() {
    this.workingConfig = JSON.parse(JSON.stringify(this.chartConfig));
    
    // Initialize defaults if not set
    if (!this.workingConfig.colorScheme || this.workingConfig.colorScheme.length === 0) {
      this.workingConfig.colorScheme = this.predefinedColorSchemes[0].colors;
    }
    if (!this.workingConfig.height) {
      this.workingConfig.height = '400px';
    }
    if (!this.workingConfig.width) {
      this.workingConfig.width = '100%';
    }
  }

  applyColorScheme(scheme: any) {
    this.workingConfig.colorScheme = [...scheme.colors];
  }

  addCustomColor() {
    this.workingConfig.colorScheme.push('#000000');
  }

  removeColor(index: number) {
    this.workingConfig.colorScheme.splice(index, 1);
  }

  save() {
    this.saveConfiguration.emit(this.workingConfig);
  }

  preview() {
    // Emit temporary config for preview
    this.saveConfiguration.emit(this.workingConfig);
  }
}