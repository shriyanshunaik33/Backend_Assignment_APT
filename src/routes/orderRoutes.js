const express = require('express');
const router = express.Router();

const { pool } = require('../config/db');


// create new order
router.post('/', async (req, res) => {
  try {

    const {
      customer_name,
      product_name,
      status = 'PENDING'
    } = req.body;

    if (!customer_name || !product_name) {
      return res.status(400).json({
        error: 'customer_name and product_name are required'
      });
    }

    const result = await pool.query(
      `
      INSERT INTO orders (
        customer_name,
        product_name,
        status
      )
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [customer_name, product_name, status]
    );

    console.log(`Order created: #${result.rows[0].id}`);

    res.status(201).json(result.rows[0]);

  } catch (err) {

    console.error(
      'Error creating order:',
      err.message
    );

    res.status(500).json({
      error: 'Failed to create order'
    });
  }
});


// get all orders
router.get('/', async (req, res) => {
  try {

    const result = await pool.query(
      `
      SELECT *
      FROM orders
      ORDER BY updated_at DESC
      `
    );

    res.json(result.rows);

  } catch (err) {

    console.error(
      'Error fetching orders:',
      err.message
    );

    res.status(500).json({
      error: 'Failed to fetch orders'
    });
  }
});


// update order
router.put('/:id', async (req, res) => {
  try {

    const { id } = req.params;

    const {
      customer_name,
      product_name,
      status
    } = req.body;

    const result = await pool.query(
      `
      UPDATE orders
      SET
        customer_name = COALESCE($1, customer_name),
        product_name = COALESCE($2, product_name),
        status = COALESCE($3, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
      `,
      [customer_name, product_name, status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    console.log(`Order updated: #${id}`);

    res.json(result.rows[0]);

  } catch (err) {

    console.error(
      'Error updating order:',
      err.message
    );

    res.status(500).json({
      error: 'Failed to update order'
    });
  }
});


// delete order
router.delete('/:id', async (req, res) => {
  try {

    const { id } = req.params;

    const result = await pool.query(
      `
      DELETE FROM orders
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Order not found'
      });
    }

    console.log(`Order deleted: #${id}`);

    res.json({
      message: 'Order deleted',
      data: result.rows[0]
    });

  } catch (err) {

    console.error(
      'Error deleting order:',
      err.message
    );

    res.status(500).json({
      error: 'Failed to delete order'
    });
  }
});


module.exports = router;