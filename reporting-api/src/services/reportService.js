const { getPool, sql } = require('../config/database');

class ReportService {

    async executeReportQuery(queryConfig, userParams, userFilters) {
        try {
            const pool = await getPool();
            let request = pool.request();

            let finalQuery = queryConfig.QueryText;

            // Apply user parameters
            for (let param in userParams) {
                request.input(param, userParams[param]);
            }

            // Apply user-level data filters
            if (userFilters && userFilters.length > 0) {
                let filterClauses = [];
                
                for (let filter of userFilters) {
                    const paramName = `Filter_${filter.FilterColumn}`;
                    
                    if (filter.FilterOperator === 'IN') {
                        const values = filter.FilterValue.split(',');
                        filterClauses.push(`${filter.FilterColumn} IN (${values.map((_, i) => `@${paramName}_${i}`).join(',')})`);
                        values.forEach((val, i) => {
                            request.input(`${paramName}_${i}`, val.trim());
                        });
                    } else {
                        filterClauses.push(`${filter.FilterColumn} ${filter.FilterOperator} @${paramName}`);
                        request.input(paramName, filter.FilterValue);
                    }
                }

                // Inject WHERE clause or add to existing
                if (filterClauses.length > 0) {
                    const filterClause = filterClauses.join(' AND ');
                    if (finalQuery.toUpperCase().includes('WHERE')) {
                        finalQuery = finalQuery.replace(/WHERE/i, `WHERE ${filterClause} AND`);
                    } else {
                        finalQuery += ` WHERE ${filterClause}`;
                    }
                }
            }

            const result = await request.query(finalQuery);
            return result.recordset;

        } catch (error) {
            console.error('Execute query error:', error);
            throw error;
        }
    }

    async getReportConfiguration(reportId) {
        try {
            const pool = await getPool();
            
            // Get main report config
            const reportResult = await pool.request()
                .input('ReportID', sql.Int, reportId)
                .query(`
                    SELECT r.*, rc.ConfigJSON
                    FROM Reports r
                    LEFT JOIN ReportConfigurations rc ON r.ReportID = rc.ReportID
                    WHERE r.ReportID = @ReportID
                `);

            if (reportResult.recordset.length === 0) {
                throw new Error('Report not found');
            }

            const report = reportResult.recordset[0];
            const config = {
                reportId: report.ReportID,
                reportName: report.ReportName,
                reportType: report.ReportType,
                baseConfig: report.ConfigJSON ? JSON.parse(report.ConfigJSON) : {}
            };

            // Get table configuration
            if (report.ReportType === 'Table' || report.ReportType === 'Pivot') {
                const tableConfig = await pool.request()
                    .input('ReportID', sql.Int, reportId)
                    .query(`
                        SELECT * FROM TableConfigurations
                        WHERE ReportID = @ReportID
                        ORDER BY DisplayOrder
                    `);
                config.columns = tableConfig.recordset;
            }

            // Get chart configuration
            if (report.ReportType === 'Chart') {
                const chartConfig = await pool.request()
                    .input('ReportID', sql.Int, reportId)
                    .query(`
                        SELECT * FROM ChartConfigurations
                        WHERE ReportID = @ReportID
                    `);
                config.chartConfig = chartConfig.recordset[0];
            }

            // Get pivot configuration
            if (report.ReportType === 'Pivot') {
                const pivotConfig = await pool.request()
                    .input('ReportID', sql.Int, reportId)
                    .query(`
                        SELECT * FROM PivotConfigurations
                        WHERE ReportID = @ReportID
                    `);
                
                if (pivotConfig.recordset.length > 0) {
                    const pivot = pivotConfig.recordset[0];
                    config.pivotConfig = {
                        rowFields: JSON.parse(pivot.RowFields || '[]'),
                        columnFields: JSON.parse(pivot.ColumnFields || '[]'),
                        valueFields: JSON.parse(pivot.ValueFields || '[]'),
                        filterFields: JSON.parse(pivot.FilterFields || '[]'),
                        showRowTotals: pivot.ShowRowTotals,
                        showColumnTotals: pivot.ShowColumnTotals,
                        showGrandTotal: pivot.ShowGrandTotal
                    };
                }
            }

            return config;

        } catch (error) {
            console.error('Get configuration error:', error);
            throw error;
        }
    }

    async saveReportConfiguration(reportId, configuration) {
        try {
            const pool = await getPool();
            const transaction = new sql.Transaction(pool);
            
            await transaction.begin();

            try {
                // Save main config
                await transaction.request()
                    .input('ReportID', sql.Int, reportId)
                    .input('ConfigType', sql.NVarChar, configuration.reportType)
                    .input('ConfigJSON', sql.NVarChar, JSON.stringify(configuration))
                    .query(`
                        MERGE ReportConfigurations AS target
                        USING (SELECT @ReportID AS ReportID) AS source
                        ON target.ReportID = source.ReportID
                        WHEN MATCHED THEN
                            UPDATE SET ConfigJSON = @ConfigJSON, ModifiedDate = GETDATE()
                        WHEN NOT MATCHED THEN
                            INSERT (ReportID, ConfigType, ConfigJSON)
                            VALUES (@ReportID, @ConfigType, @ConfigJSON);
                    `);

                // Save table columns if present
                if (configuration.columns && configuration.columns.length > 0) {
                    // Delete existing
                    await transaction.request()
                        .input('ReportID', sql.Int, reportId)
                        .query(`DELETE FROM TableConfigurations WHERE ReportID = @ReportID`);

                    // Insert new
                    for (let col of configuration.columns) {
                        await transaction.request()
                            .input('ReportID', sql.Int, reportId)
                            .input('ColumnName', sql.NVarChar, col.ColumnName)
                            .input('DisplayName', sql.NVarChar, col.DisplayName)
                            .input('DataType', sql.NVarChar, col.DataType || 'string')
                            .input('Width', sql.NVarChar, col.Width || 'auto')
                            .input('Alignment', sql.NVarChar, col.Alignment || 'left')
                            .input('DisplayOrder', sql.Int, col.DisplayOrder)
                            .input('IsVisible', sql.Bit, col.IsVisible !== false)
                            .input('IsSortable', sql.Bit, col.IsSortable !== false)
                            .input('IsFilterable', sql.Bit, col.IsFilterable !== false)
                            .input('Format', sql.NVarChar, col.Format || '')
                            .input('FontFamily', sql.NVarChar, col.FontFamily || 'Arial')
                            .input('FontSize', sql.NVarChar, col.FontSize || '14px')
                            .input('FontWeight', sql.NVarChar, col.FontWeight || 'normal')
                            .input('BackgroundColor', sql.NVarChar, col.BackgroundColor || '#FFFFFF')
                            .input('TextColor', sql.NVarChar, col.TextColor || '#000000')
                            .input('HasTotal', sql.Bit, col.HasTotal || false)
                            .input('TotalType', sql.NVarChar, col.TotalType || '')
                            .query(`
                                INSERT INTO TableConfigurations 
                                (ReportID, ColumnName, DisplayName, DataType, Width, Alignment, 
                                 DisplayOrder, IsVisible, IsSortable, IsFilterable, Format,
                                 FontFamily, FontSize, FontWeight, BackgroundColor, TextColor,
                                 HasTotal, TotalType)
                                VALUES 
                                (@ReportID, @ColumnName, @DisplayName, @DataType, @Width, @Alignment,
                                 @DisplayOrder, @IsVisible, @IsSortable, @IsFilterable, @Format,
                                 @FontFamily, @FontSize, @FontWeight, @BackgroundColor, @TextColor,
                                 @HasTotal, @TotalType)
                            `);
                    }
                }

                // Save chart config if present
                if (configuration.chartConfig) {
                    const chart = configuration.chartConfig;
                    await transaction.request()
                        .input('ReportID', sql.Int, reportId)
                        .input('ChartType', sql.NVarChar, chart.ChartType)
                        .input('ChartTitle', sql.NVarChar, chart.ChartTitle || '')
                        .input('XAxisColumn', sql.NVarChar, chart.XAxisColumn)
                        .input('YAxisColumn', sql.NVarChar, chart.YAxisColumn)
                        .input('SeriesColumn', sql.NVarChar, chart.SeriesColumn || '')
                        .input('ColorScheme', sql.NVarChar, JSON.stringify(chart.ColorScheme || []))
                        .input('ShowLegend', sql.Bit, chart.ShowLegend !== false)
                        .input('ShowDataLabels', sql.Bit, chart.ShowDataLabels || false)
                        .input('Height', sql.NVarChar, chart.Height || '400px')
                        .input('Width', sql.NVarChar, chart.Width || '100%')
                        .input('ChartOptions', sql.NVarChar, JSON.stringify(chart.ChartOptions || {}))
                        .query(`
                            MERGE ChartConfigurations AS target
                            USING (SELECT @ReportID AS ReportID) AS source
                            ON target.ReportID = source.ReportID
                            WHEN MATCHED THEN
                                UPDATE SET 
                                    ChartType = @ChartType,
                                    ChartTitle = @ChartTitle,
                                    XAxisColumn = @XAxisColumn,
                                    YAxisColumn = @YAxisColumn,
                                    SeriesColumn = @SeriesColumn,
                                    ColorScheme = @ColorScheme,
                                    ShowLegend = @ShowLegend,
                                    ShowDataLabels = @ShowDataLabels,
                                    Height = @Height,
                                    Width = @Width,
                                    ChartOptions = @ChartOptions
                            WHEN NOT MATCHED THEN
                                INSERT (ReportID, ChartType, ChartTitle, XAxisColumn, YAxisColumn,
                                        SeriesColumn, ColorScheme, ShowLegend, ShowDataLabels,
                                        Height, Width, ChartOptions)
                                VALUES (@ReportID, @ChartType, @ChartTitle, @XAxisColumn, @YAxisColumn,
                                        @SeriesColumn, @ColorScheme, @ShowLegend, @ShowDataLabels,
                                        @Height, @Width, @ChartOptions);
                        `);
                }

                // Save pivot config if present
                if (configuration.pivotConfig) {
                    const pivot = configuration.pivotConfig;
                    await transaction.request()
                        .input('ReportID', sql.Int, reportId)
                        .input('RowFields', sql.NVarChar, JSON.stringify(pivot.rowFields || []))
                        .input('ColumnFields', sql.NVarChar, JSON.stringify(pivot.columnFields || []))
                        .input('ValueFields', sql.NVarChar, JSON.stringify(pivot.valueFields || []))
                        .input('FilterFields', sql.NVarChar, JSON.stringify(pivot.filterFields || []))
                        .input('ShowRowTotals', sql.Bit, pivot.showRowTotals !== false)
                        .input('ShowColumnTotals', sql.Bit, pivot.showColumnTotals !== false)
                        .input('ShowGrandTotal', sql.Bit, pivot.showGrandTotal !== false)
                        .query(`
                            MERGE PivotConfigurations AS target
                            USING (SELECT @ReportID AS ReportID) AS source
                            ON target.ReportID = source.ReportID
                            WHEN MATCHED THEN
                                UPDATE SET 
                                    RowFields = @RowFields,
                                    ColumnFields = @ColumnFields,
                                    ValueFields = @ValueFields,
                                    FilterFields = @FilterFields,
                                    ShowRowTotals = @ShowRowTotals,
                                    ShowColumnTotals = @ShowColumnTotals,
                                    ShowGrandTotal = @ShowGrandTotal
                            WHEN NOT MATCHED THEN
                                INSERT (ReportID, RowFields, ColumnFields, ValueFields, FilterFields,
                                        ShowRowTotals, ShowColumnTotals, ShowGrandTotal)
                                VALUES (@ReportID, @RowFields, @ColumnFields, @ValueFields, @FilterFields,
                                        @ShowRowTotals, @ShowColumnTotals, @ShowGrandTotal);
                        `);
                }

                await transaction.commit();

            } catch (error) {
                await transaction.rollback();
                throw error;
            }

        } catch (error) {
            console.error('Save configuration error:', error);
            throw error;
        }
    }
}

module.exports = new ReportService();