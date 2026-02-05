const { getPool, sql } = require('../config/database');

class AccessControlService {

    async checkReportAccess(userId, reportId, accessType = 'view') {
        try {
            const pool = await getPool();
            
            const accessMap = {
                'view': 'CanView',
                'edit': 'CanEdit',
                'delete': 'CanDelete',
                'export': 'CanExport'
            };

            const column = accessMap[accessType.toLowerCase()] || 'CanView';

            const result = await pool.request()
                .input('UserID', sql.Int, userId)
                .input('ReportID', sql.Int, reportId)
                .query(`
                    SELECT COUNT(*) as HasAccess
                    FROM ReportAccess ra
                    WHERE ra.ReportID = @ReportID
                    AND ${column} = 1
                    AND (
                        ra.UserID = @UserID 
                        OR ra.RoleID IN (
                            SELECT RoleID FROM UserRoles WHERE UserID = @UserID
                        )
                    )
                `);

            return result.recordset[0].HasAccess > 0;

        } catch (error) {
            console.error('Check access error:', error);
            return false;
        }
    }

    async getUserDataFilters(userId, reportId) {
        try {
            const pool = await getPool();
            
            const result = await pool.request()
                .input('UserID', sql.Int, userId)
                .input('ReportID', sql.Int, reportId)
                .query(`
                    SELECT FilterColumn, FilterOperator, FilterValue
                    FROM UserDataFilters
                    WHERE UserID = @UserID 
                    AND (ReportID = @ReportID OR ReportID IS NULL)
                    AND IsActive = 1
                `);

            return result.recordset;

        } catch (error) {
            console.error('Get user filters error:', error);
            return [];
        }
    }
}

module.exports = new AccessControlService();