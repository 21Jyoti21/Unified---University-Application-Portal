const pool = require('../db');

class TicketController {
  async createTicket(req, res, next) {
    try {
      const { applicationId, title, description, category, priority } = req.body;

      if (!title || !description) {
        return res.status(400).json({ error: 'Title and description are required' });
      }

      const result = await pool.query(
        `INSERT INTO support_tickets (student_id, application_id, title, description, category, priority)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [req.user.id, applicationId || null, title, description, category || 'GENERAL', priority || 'MEDIUM']
      );

      res.status(201).json({
        message: 'Support ticket created successfully',
        ticket: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyTickets(req, res, next) {
    try {
      const result = await pool.query(
        `SELECT t.*, 
                a.id as application_id,
                u.first_name || ' ' || u.last_name as assigned_to_name
         FROM support_tickets t
         LEFT JOIN applications a ON t.application_id = a.id
         LEFT JOIN users u ON t.assigned_to = u.id
         WHERE t.student_id = $1
         ORDER BY t.created_at DESC`,
        [req.user.id]
      );

      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  async getAllTickets(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        priority: req.query.priority,
        category: req.query.category,
      };

      let query = `SELECT t.*, 
                          us.email as student_email,
                          us.first_name || ' ' || us.last_name as student_name,
                          u.first_name || ' ' || u.last_name as assigned_to_name
                   FROM support_tickets t
                   JOIN users us ON t.student_id = us.id
                   LEFT JOIN users u ON t.assigned_to = u.id
                   WHERE 1=1`;

      const params = [];
      let paramIndex = 1;

      if (filters.status) {
        query += ` AND t.status = $${paramIndex}`;
        params.push(filters.status);
        paramIndex++;
      }

      if (filters.priority) {
        query += ` AND t.priority = $${paramIndex}`;
        params.push(filters.priority);
        paramIndex++;
      }

      if (filters.category) {
        query += ` AND t.category = $${paramIndex}`;
        params.push(filters.category);
        paramIndex++;
      }

      query += ' ORDER BY t.created_at DESC';

      const result = await pool.query(query, params);
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  async getTicket(req, res, next) {
    try {
      const { id } = req.params;

      let query;
      let params;

      if (req.user.role === 'student') {
        query = `SELECT t.*, 
                        us.email as student_email,
                        us.first_name || ' ' || us.last_name as student_name
                 FROM support_tickets t
                 JOIN users us ON t.student_id = us.id
                 WHERE t.id = $1 AND t.student_id = $2`;
        params = [id, req.user.id];
      } else {
        query = `SELECT t.*, 
                        us.email as student_email,
                        us.first_name || ' ' || us.last_name as student_name,
                        u.first_name || ' ' || u.last_name as assigned_to_name
                 FROM support_tickets t
                 JOIN users us ON t.student_id = us.id
                 LEFT JOIN users u ON t.assigned_to = u.id
                 WHERE t.id = $1`;
        params = [id];
      }

      const result = await pool.query(query, params);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Ticket not found' });
      }

      const ticket = result.rows[0];

      // Get messages
      const messagesResult = await pool.query(
        `SELECT tm.*, u.first_name || ' ' || u.last_name as user_name, u.role
         FROM ticket_messages tm
         JOIN users u ON tm.user_id = u.id
         WHERE tm.ticket_id = $1
         ORDER BY tm.created_at ASC`,
        [id]
      );

      ticket.messages = messagesResult.rows;

      res.json(ticket);
    } catch (error) {
      next(error);
    }
  }

  async addMessage(req, res, next) {
    try {
      const { id } = req.params;
      const { message, isInternal } = req.body;

      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Verify ticket access
      let ticketQuery;
      let ticketParams;

      if (req.user.role === 'student') {
        ticketQuery = 'SELECT id FROM support_tickets WHERE id = $1 AND student_id = $2';
        ticketParams = [id, req.user.id];
      } else {
        ticketQuery = 'SELECT id FROM support_tickets WHERE id = $1';
        ticketParams = [id];
      }

      const ticketResult = await pool.query(ticketQuery, ticketParams);

      if (ticketResult.rows.length === 0) {
        return res.status(404).json({ error: 'Ticket not found' });
      }

      // Add message
      const result = await pool.query(
        `INSERT INTO ticket_messages (ticket_id, user_id, message, is_internal)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [id, req.user.id, message, isInternal || false]
      );

      // Update ticket status if student replies
      if (req.user.role === 'student') {
        await pool.query(
          `UPDATE support_tickets SET status = 'IN_PROGRESS' WHERE id = $1 AND status = 'RESOLVED'`,
          [id]
        );
      }

      res.status(201).json({
        message: 'Message added successfully',
        ticketMessage: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }

  async updateTicketStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status, assignedTo } = req.body;

      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      const updateFields = ['status = $1'];
      const params = [status];
      let paramIndex = 2;

      if (assignedTo) {
        updateFields.push(`assigned_to = $${paramIndex}`);
        params.push(assignedTo);
        paramIndex++;
      }

      if (status === 'RESOLVED') {
        updateFields.push(`resolved_at = CURRENT_TIMESTAMP`);
      }

      params.push(id);
      params.push(req.user.id);

      const result = await pool.query(
        `UPDATE support_tickets 
         SET ${updateFields.join(', ')}
         WHERE id = $${paramIndex} AND student_id = $${paramIndex + 1}
         RETURNING *`,
        params
      );

      if (result.rows.length === 0) {
        // Admin can update any ticket
        const adminResult = await pool.query(
          `UPDATE support_tickets 
           SET ${updateFields.join(', ')}
           WHERE id = $${paramIndex}
           RETURNING *`,
          [...params.slice(0, -1)]
        );

        if (adminResult.rows.length === 0) {
          return res.status(404).json({ error: 'Ticket not found' });
        }

        return res.json({
          message: 'Ticket status updated successfully',
          ticket: adminResult.rows[0],
        });
      }

      res.json({
        message: 'Ticket status updated successfully',
        ticket: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TicketController();


