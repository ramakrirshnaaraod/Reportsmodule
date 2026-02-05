const jwt = require('jsonwebtoken');
const { getPool } = require('../config/database');

const authenticateToken = async (req, res, next) => {
    try {
        const token = req.headers['authorization']?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({ error: 'Access token required' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const pool = await getPool();
        const result = await pool.request()
            .input('UserID', decoded.userId)
            .query(`
                SELECT u.UserID, u.Username, u.Email, u.FullName,
                       STRING_AGG(r.RoleName, ',') as Roles
                FROM Users u
                LEFT JOIN UserRoles ur ON u.UserID = ur.UserID
                LEFT JOIN Roles r ON ur.RoleID = r.RoleID
                WHERE u.UserID = @UserID AND u.IsActive = 1
                GROUP BY u.UserID, u.Username, u.Email, u.FullName
            `);

        if (result.recordset.length === 0) {
            return res.status(403).json({ error: 'User not found or inactive' });
        }

        req.user = result.recordset[0];
        next();
    } catch (error) {
        return res.status(403).json({ error: 'Invalid or expired token' });
    }
};

module.exports = { authenticateToken };