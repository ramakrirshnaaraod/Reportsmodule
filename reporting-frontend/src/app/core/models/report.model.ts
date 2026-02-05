export interface Report {
  reportId: number;
  reportName: string;
  reportDescription: string;
  reportType: 'Table' | 'Chart' | 'Pivot' | 'Dashboard';
  categoryId?: number;
  categoryName?: string;
  isFavorite: boolean;
  createdDate: Date;
}

export interface ReportData {
  data: any[];
  configuration: ReportConfiguration;
  metadata: {
    recordCount: number;
    executedAt: Date;
  };
}

export interface ReportConfiguration {
  reportId: number;
  reportName: string;
  reportType: string;
  columns?: ColumnConfiguration[];
  chartConfig?: ChartConfiguration;
  pivotConfig?: PivotConfiguration;
}

export interface ColumnConfiguration {
  columnName: string;
  displayName: string;
  dataType: string;
  width: string;
  alignment: 'left' | 'center' | 'right';
  displayOrder: number;
  isVisible: boolean;
  isSortable: boolean;
  isFilterable: boolean;
  format?: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  backgroundColor: string;
  textColor: string;
  hasTotal: boolean;
  totalType?: 'SUM' | 'AVG' | 'COUNT' | 'MIN' | 'MAX';
}

export interface ChartConfiguration {
  chartType: 'Bar' | 'Line' | 'Pie' | 'Area' | 'Scatter' | 'Doughnut' | 'Radar';
  chartTitle: string;
  xAxisColumn: string;
  yAxisColumn: string;
  seriesColumn?: string;
  colorScheme: string[];
  showLegend: boolean;
  showDataLabels: boolean;
  height: string;
  width: string;
  chartOptions?: any;
}

export interface PivotConfiguration {
  rowFields: string[];
  columnFields: string[];
  valueFields: ValueField[];
  filterFields: string[];
  showRowTotals: boolean;
  showColumnTotals: boolean;
  showGrandTotal: boolean;
}

export interface ValueField {
  field: string;
  aggregation: 'SUM' | 'AVG' | 'COUNT' | 'MIN' | 'MAX';
  displayName?: string;
}

export interface ReportParameter {
  parameterId: number;
  parameterName: string;
  parameterLabel: string;
  parameterType: 'Text' | 'Number' | 'Date' | 'Dropdown' | 'MultiSelect';
  defaultValue?: any;
  isRequired: boolean;
  displayOrder: number;
  options?: any[];
}

export interface ReportFilter {
  column: string;
  operator: string;
  value: any;
  dataType: string;
}