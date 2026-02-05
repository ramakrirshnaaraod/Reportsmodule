import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Report, ReportData, ReportConfiguration, ReportParameter } from '../models/report.model';

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  getReports(filters?: any): Observable<Report[]> {
    let params = new HttpParams();
    if (filters) {
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params = params.set(key, filters[key]);
        }
      });
    }
    return this.http.get<Report[]>(this.apiUrl, { params });
  }

  getReportData(reportId: number, parameters?: any): Observable<ReportData> {
    return this.http.post<ReportData>(`${this.apiUrl}/${reportId}/data`, parameters || {});
  }

  getReportConfiguration(reportId: number): Observable<ReportConfiguration> {
    return this.http.get<ReportConfiguration>(`${this.apiUrl}/${reportId}/config`);
  }

  saveReportConfiguration(reportId: number, config: ReportConfiguration): Observable<any> {
    return this.http.put(`${this.apiUrl}/${reportId}/config`, config);
  }

  getReportParameters(reportId: number): Observable<ReportParameter[]> {
    return this.http.get<ReportParameter[]>(`${this.apiUrl}/${reportId}/parameters`);
  }

  toggleFavorite(reportId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${reportId}/favorite`, {});
  }

  exportReport(reportId: number, format: string, parameters?: any): Observable<Blob> {
    return this.http.post(`${this.apiUrl}/${reportId}/export`, 
      { format, parameters },
      { responseType: 'blob' }
    );
  }
}