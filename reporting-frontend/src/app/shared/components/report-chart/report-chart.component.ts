import { Component, Input, OnInit, ViewChild, ElementRef } from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';
import { ChartConfiguration as ReportChartConfig } from '../../../core/models/report.model';

Chart.register(...registerables);

@Component({
  selector: 'app-report-chart',
  templateUrl: './report-chart.component.html',
  styleUrls: ['./report-chart.component.scss']
})
export class ReportChartComponent implements OnInit {
  @ViewChild('chartCanvas', { static: true }) chartCanvas!: ElementRef<HTMLCanvasElement>;
  
  @Input() data: any[] = [];
  @Input() chartConfig!: ReportChartConfig;

  chart?: Chart;

  ngOnInit() {
    this.renderChart();
  }

  ngOnDestroy() {
    if (this.chart) {
      this.chart.destroy();
    }
  }

  renderChart() {
    if (!this.data || !this.chartConfig) return;

    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    // Prepare data based on chart configuration
    const labels = this.data.map(row => row[this.chartConfig.xAxisColumn]);
    
    let datasets: any[] = [];

    if (this.chartConfig.seriesColumn) {
      // Multiple series
      const seriesMap = new Map<string, any[]>();
      
      this.data.forEach(row => {
        const series = row[this.chartConfig.seriesColumn!];
        if (!seriesMap.has(series)) {
          seriesMap.set(series, []);
        }
        seriesMap.get(series)!.push(row[this.chartConfig.yAxisColumn]);
      });

      let colorIndex = 0;
      seriesMap.forEach((values, seriesName) => {
        datasets.push({
          label: seriesName,
          data: values,
          backgroundColor: this.chartConfig.colorScheme[colorIndex] || this.getRandomColor(),
          borderColor: this.chartConfig.colorScheme[colorIndex] || this.getRandomColor(),
          borderWidth: 2
        });
        colorIndex = (colorIndex + 1) % this.chartConfig.colorScheme.length;
      });

    } else {
      // Single series
      datasets.push({
        label: this.chartConfig.yAxisColumn,
        data: this.data.map(row => row[this.chartConfig.yAxisColumn]),
        backgroundColor: this.chartConfig.colorScheme,
        borderColor: this.chartConfig.colorScheme.map(color => this.darkenColor(color, 20)),
        borderWidth: 2
      });
    }

    const chartType = this.chartConfig.chartType.toLowerCase() as ChartType;

    const config: ChartConfiguration = {
      type: chartType,
      data: {
        labels: labels,
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: this.chartConfig.showLegend,
            position: 'top'
          },
          title: {
            display: !!this.chartConfig.chartTitle,
            text: this.chartConfig.chartTitle
          },
          datalabels: {
            display: this.chartConfig.showDataLabels,
            color: '#000'
          }
        },
        scales: chartType !== 'pie' && chartType !== 'doughnut' ? {
          y: {
            beginAtZero: true
          }
        } : undefined,
        ...this.chartConfig.chartOptions
      }
    };

    this.chart = new Chart(ctx, config);
  }

  getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  darkenColor(color: string, percent: number): string {
    const num = parseInt(color.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) - amt;
    const G = (num >> 8 & 0x00FF) - amt;
    const B = (num & 0x0000FF) - amt;
    return '#' + (
      0x1000000 + 
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    ).toString(16).slice(1);
  }

  downloadChart() {
    if (!this.chart) return;
    
    const url = this.chart.toBase64Image();
    const link = document.createElement('a');
    link.download = 'chart.png';
    link.href = url;
    link.click();
  }
}