const { getPool, sql } = require('../config/database');
const reportService = require('../services/reportService');
const accessControl = require('../services/accessControl');

class ReportsController {
    
    // Get all reports with access control
    async getAllReports(req, res) {
        try {
            const userId = req.user.UserID;
            const { category, search, type } = req.query;

            const pool = await getPool();
            let query = `
                SELECT DISTINCT r.ReportID, r.ReportName, r.ReportDescription, 
                       r.ReportType, r.CreatedDate, rc.CategoryName,
                       CASE WHEN rf.FavoriteID IS NOT NULL THEN 1 ELSE 0 END as IsFavorite
                FROM Reports r
                INNER JOIN ReportAccess ra ON r.ReportID = ra.ReportID
                LEFT JOIN ReportCategories rc ON r.CategoryID = rc.CategoryID
                LEFT JOIN ReportFavorites rf ON r.ReportID = rf.ReportID AND rf.UserID = @UserID
                WHERE r.IsActive = 1
                AND (ra.UserID = @UserID OR ra.RoleID IN (
                    SELECT RoleID FROM UserRoles WHERE UserID = @UserID
                ))
                AND ra.CanView = 1
            `;

            const request = pool.request().input('UserID', sql.Int, userId);

            if (category) {
                query += ` AND r.CategoryID = @CategoryID`;
                request.input('CategoryID', sql.Int, category);
            }

            if (search) {
                query += ` AND (r.ReportName LIKE @Search OR r.ReportDescription LIKE @Search)`;
                request.input('Search', sql.NVarChar, `%${search}%`);
            }

            if (type) {
                query += ` AND r.ReportType = @ReportType`;
                request.input('ReportType', sql.NVarChar, type);
            }

            query += ` ORDER BY r.ReportName`;

            const result = await request.query(query);
            res.json(result.recordset);

        } catch (error) {
            console.error('Get reports error:', error);
            res.status(500).json({ error: 'Failed to fetch reports' });
        }
    }

    // Get report data with user filters
    async getReportData(req, res) {
        try {
            const { reportId } = req.params;
            const userId = req.user.UserID;
            const userParams = req.body;

            // Check access
            const hasAccess = await accessControl.checkReportAccess(userId, reportId, 'view');
            if (!hasAccess) {
                return res.status(403).json({ error: 'Access denied' });
            }

            // Get report query
            const pool = await getPool();
            const queryResult = await pool.request()
                .input('ReportID', sql.Int, reportId)
                .query(`
                    SELECT rq.QueryText, rq.QueryType, rq.ProcedureName, ds.ConnectionString
                    FROM ReportQueries rq
                    INNER JOIN DataSources ds ON rq.DataSourceID = ds.DataSourceID
                    WHERE rq.ReportID = @ReportID AND rq.IsActive = 1
                `);

            if (queryResult.recordset.length === 0) {
                return res.status(404).json({ error: 'Report query not found' });
            }

            const queryConfig = queryResult.recordset[0];

            // Get user-level data filters
            const userFilters = await accessControl.getUserDataFilters(userId, reportId);

            // Execute query with filters
            const data = await reportService.executeReportQuery(
                queryConfig,
                userParams,
                userFilters
            );

            // Get report configuration
            const config = await reportService.getReportConfiguration(reportId);

            // Log access
            await this.logReportAccess(userId, reportId, 'View', userParams);

            res.json({
                data: data,
                configuration: config,
                metadata: {
                    recordCount: data.length,
                    executedAt: new Date()
                }
            });

        } catch (error) {
            console.error('Get report data error:', error);
            res.status(500).json({ error: 'Failed to fetch report data' });
        }
    }

    // Get report configuration
    async getReportConfig(req, res) {
        try {
            const { reportId } = req.params;
            const userId = req.user.UserID;

            const hasAccess = await accessControl.checkReportAccess(userId, reportId, 'view');
            if (!hasAccess) {
                return res.status(403).json({ error: 'Access denied' });
            }

            const config = await reportService.getReportConfiguration(reportId);
            res.json(config);

        } catch (error) {
            console.error('Get report config error:', error);
            res.status(500).json({ error: 'Failed to fetch report configuration' });
        }
    }

    // Save report configuration
    async saveReportConfig(req, res) {
        try {
            const { reportId } = req.params;
            const userId = req.user.UserID;
            const configuration = req.body;

            const hasAccess = await accessControl.checkReportAccess(userId, reportId, 'edit');
            if (!hasAccess) {
                return res.status(403).json({ error: 'Edit access denied' });
            }

            await reportService.saveReportConfiguration(reportId, configuration);
            
            await this.logReportAccess(userId, reportId, 'Edit', configuration);

            res.json({ message: 'Configuration saved successfully' });

        } catch (error) {
            console.error('Save report config error:', error);
            res.status(500).json({ error: 'Failed to save configuration' });
        }
    }

    // Get report parameters
    async getReportParameters(req, res) {
        try {
            const { reportId } = req.params;
            const userId = req.user.UserID;

            const hasAccess = await accessControl.checkReportAccess(userId, reportId, 'view');
            if (!hasAccess) {
                return res.status(403).json({ error: 'Access denied' });
            }

            const pool = await getPool();
            const result = await pool.request()
                .input('ReportID', sql.Int, reportId)
                .query(`
                    SELECT ParameterID, ParameterName, ParameterLabel, 
                           ParameterType, DefaultValue, IsRequired, 
                           DisplayOrder, DataSourceQuery
                    FROM ReportParameters
                    WHERE ReportID = @ReportID
                    ORDER BY DisplayOrder
                `);

            // For dropdown parameters, fetch options
            for (let param of result.recordset) {
                if (param.DataSourceQuery && (param.ParameterType === 'Dropdown' || param.ParameterType === 'MultiSelect')) {
                    const optionsResult = await pool.request().query(param.DataSourceQuery);
                    param.options = optionsResult.recordset;
                }
            }

            res.json(result.recordset);

        } catch (error) {
            console.error('Get report parameters error:', error);
            res.status(500).json({ error: 'Failed to fetch parameters' });
        }
    }

    // Toggle favorite
    async toggleFavorite(req, res) {
        try {
            const { reportId } = req.params;
            const userId = req.user.UserID;

            const pool = await getPool();
            
            // Check if already favorite
            const checkResult = await pool.request()
                .input('UserID', sql.Int, userId)
                .input('ReportID', sql.Int, reportId)
                .query(`
                    SELECT FavoriteID FROM ReportFavorites 
                    WHERE UserID = @UserID AND ReportID = @ReportID
                `);

            if (checkResult.recordset.length > 0) {
                // Remove from favorites
                await pool.request()
                    .input('FavoriteID', sql.Int, checkResult.recordset[0].FavoriteID)
                    .query(`DELETE FROM ReportFavorites WHERE FavoriteID = @FavoriteID`);
                
                res.json({ isFavorite: false, message: 'Removed from favorites' });
            } else {
                // Add to favorites
                await pool.request()
                    .input('UserID', sql.Int, userId)
                    .input('ReportID', sql.Int, reportId)
                    .query(`
                        INSERT INTO ReportFavorites (UserID, ReportID) 
                        VALUES (@UserID, @ReportID)
                    `);
                
                res.json({ isFavorite: true, message: 'Added to favorites' });
            }

        } catch (error) {
            console.error('Toggle favorite error:', error);
            res.status(500).json({ error: 'Failed to toggle favorite' });
        }
    }

    // Log report access
    async logReportAccess(userId, reportId, action, parameters) {
        try {
            const pool = await getPool();
            await pool.request()
                .input('ReportID', sql.Int, reportId)
                .input('UserID', sql.Int, userId)
                .input('Action', sql.NVarChar, action)
                .input('Parameters', sql.NVarChar, JSON.stringify(parameters))
                .query(`
                    INSERT INTO ReportAuditLog (ReportID, UserID, Action, Parameters)
                    VALUES (@ReportID, @UserID, @Action, @Parameters)
                `);
        } catch (error) {
            console.error('Log access error:', error);
        }
    }
}

module.exports = new ReportsController();