const pool = require('../db');

class AnalyticsController {
  async getDashboardStats(req, res, next) {
    try {
      const stats = {};

      // Total applications
      const totalApps = await pool.query('SELECT COUNT(*) as count FROM applications');
      stats.totalApplications = parseInt(totalApps.rows[0].count);

      // Applications by status
      const statusStats = await pool.query(
        `SELECT status, COUNT(*) as count 
         FROM applications 
         GROUP BY status`
      );
      stats.applicationsByStatus = statusStats.rows;

      // Recent applications (last 30 days)
      const recentApps = await pool.query(
        `SELECT COUNT(*) as count 
         FROM applications 
         WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'`
      );
      stats.recentApplications = parseInt(recentApps.rows[0].count);

      // Applications requiring attention (AI_FLAGGED, ISSUE_RAISED)
      const attentionApps = await pool.query(
        `SELECT COUNT(*) as count 
         FROM applications 
         WHERE status IN ('AI_FLAGGED', 'ISSUE_RAISED', 'VERIFYING')`
      );
      stats.applicationsRequiringAttention = parseInt(attentionApps.rows[0].count);

      // Pending payments
      const pendingPayments = await pool.query(
        `SELECT COUNT(*) as count 
         FROM payments 
         WHERE status = 'PENDING'`
      );
      stats.pendingPayments = parseInt(pendingPayments.rows[0].count);

      // Active support tickets
      const activeTickets = await pool.query(
        `SELECT COUNT(*) as count 
         FROM support_tickets 
         WHERE status IN ('OPEN', 'IN_PROGRESS')`
      );
      stats.activeTickets = parseInt(activeTickets.rows[0].count);

      // Applications by university
      const uniStats = await pool.query(
        `SELECT u.name, u.code, COUNT(a.id) as count
         FROM universities u
         LEFT JOIN programs p ON u.id = p.university_id
         LEFT JOIN applications a ON p.id = a.program_id
         GROUP BY u.id, u.name, u.code
         ORDER BY count DESC`
      );
      stats.applicationsByUniversity = uniStats.rows;

      // Applications by program
      const programStats = await pool.query(
        `SELECT p.id, p.name, p.code, u.code as university_code, u.name as university_name, COUNT(a.id) as count
         FROM programs p
         LEFT JOIN universities u ON p.university_id = u.id
         LEFT JOIN applications a ON p.id = a.program_id
         GROUP BY p.id, p.name, p.code, u.code, u.name
         ORDER BY count DESC
         LIMIT 10`
      );
      stats.topPrograms = programStats.rows;

      res.json(stats);
    } catch (error) {
      next(error);
    }
  }

  async getApplicationTrends(req, res, next) {
    try {
      const { days = 30 } = req.query;
      const daysInt = parseInt(days, 10) || 30;

      const result = await pool.query(
        `SELECT DATE(created_at) as date, COUNT(*) as count, status
         FROM applications
         WHERE created_at >= CURRENT_DATE - INTERVAL '1 day' * $1
         GROUP BY DATE(created_at), status
         ORDER BY date ASC`,
        [daysInt]
      );

      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AnalyticsController();


