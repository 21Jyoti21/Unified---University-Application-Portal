const pool = require('../db');
const config = require('../config');

class PaymentController {
  async createPaymentIntent(req, res, next) {
    try {
      const { applicationId, paymentType } = req.body;

      if (!applicationId || !paymentType) {
        return res.status(400).json({ error: 'Application ID and payment type are required' });
      }

      // Get application
      const appResult = await pool.query(
        'SELECT * FROM applications WHERE id = $1 AND student_id = $2',
        [applicationId, req.user.id]
      );

      if (appResult.rows.length === 0) {
        return res.status(404).json({ error: 'Application not found' });
      }

      const application = appResult.rows[0];

      // Determine amount based on payment type
      let amount = 0;
      if (paymentType === 'ISSUE_RESOLUTION') {
        amount = config.payment.issueResolutionFee;
      } else if (paymentType === 'APPLICATION_FEE') {
        amount = config.payment.applicationFee;
      } else {
        return res.status(400).json({ error: 'Invalid payment type' });
      }

      // Check if payment already exists
      const existingPayment = await pool.query(
        `SELECT * FROM payments 
         WHERE application_id = $1 AND payment_type = $2 AND status = 'COMPLETED'`,
        [applicationId, paymentType]
      );

      if (existingPayment.rows.length > 0) {
        return res.status(400).json({ error: 'Payment already completed for this type' });
      }

      // Create payment record
      const paymentResult = await pool.query(
        `INSERT INTO payments (application_id, student_id, payment_type, amount, status)
         VALUES ($1, $2, $3, $4, 'PENDING')
         RETURNING *`,
        [applicationId, req.user.id, paymentType, amount]
      );

      // In production, integrate with Stripe/PayPal/etc.
      // For now, return payment intent
      res.status(201).json({
        message: 'Payment intent created',
        payment: paymentResult.rows[0],
        clientSecret: `mock_secret_${paymentResult.rows[0].id}`, // Mock for now
      });
    } catch (error) {
      next(error);
    }
  }

  async confirmPayment(req, res, next) {
    try {
      const { paymentId, transactionId } = req.body;

      if (!paymentId || !transactionId) {
        return res.status(400).json({ error: 'Payment ID and transaction ID are required' });
      }

      // Update payment status
      const paymentResult = await pool.query(
        `UPDATE payments 
         SET status = 'COMPLETED', transaction_id = $1, completed_at = CURRENT_TIMESTAMP
         WHERE id = $2 AND student_id = $3
         RETURNING *`,
        [transactionId, paymentId, req.user.id]
      );

      if (paymentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      const payment = paymentResult.rows[0];

      // Update application status based on payment type
      if (payment.payment_type === 'APPLICATION_FEE') {
        await pool.query(
          `UPDATE applications 
           SET status = 'PAYMENT_RECEIVED'
           WHERE id = $1`,
          [payment.application_id]
        );
      }

      res.json({
        message: 'Payment confirmed successfully',
        payment: paymentResult.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }

  async getPaymentHistory(req, res, next) {
    try {
      const result = await pool.query(
        `SELECT p.*, a.program_id 
         FROM payments p
         JOIN applications a ON p.application_id = a.id
         WHERE p.student_id = $1
         ORDER BY p.created_at DESC`,
        [req.user.id]
      );

      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  async getAllPayments(req, res, next) {
    try {
      const filters = {
        status: req.query.status,
        paymentType: req.query.payment_type,
      };

      let query = `SELECT p.*, 
                          u.email as student_email,
                          u.first_name || ' ' || u.last_name as student_name,
                          a.id as application_id,
                          pr.name as program_name,
                          uni.name as university_name
                   FROM payments p
                   JOIN users u ON p.student_id = u.id
                   LEFT JOIN applications a ON p.application_id = a.id
                   LEFT JOIN programs pr ON a.program_id = pr.id
                   LEFT JOIN universities uni ON pr.university_id = uni.id
                   WHERE 1=1`;

      const params = [];
      let paramIndex = 1;

      if (filters.status) {
        query += ` AND p.status = $${paramIndex}`;
        params.push(filters.status);
        paramIndex++;
      }

      if (filters.paymentType) {
        query += ` AND p.payment_type = $${paramIndex}`;
        params.push(filters.paymentType);
        paramIndex++;
      }

      query += ' ORDER BY p.created_at DESC';

      const result = await pool.query(query, params);
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  async processRefund(req, res, next) {
    try {
      const { id } = req.params;

      // Get payment
      const paymentResult = await pool.query(
        'SELECT * FROM payments WHERE id = $1',
        [id]
      );

      if (paymentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      const payment = paymentResult.rows[0];

      if (payment.status !== 'COMPLETED') {
        return res.status(400).json({ error: 'Only completed payments can be refunded' });
      }

      // Update payment status to REFUNDED
      const result = await pool.query(
        `UPDATE payments 
         SET status = 'REFUNDED', updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [id]
      );

      res.json({
        message: 'Refund processed successfully',
        payment: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new PaymentController();


