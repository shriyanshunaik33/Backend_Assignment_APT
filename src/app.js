const express = require('express');
const cors = require('cors');
const path = require('path');

const orderRoutes = require('./routes/orderRoutes');

const websocket = require('./websocket/socket');

const app = express();


// middleware
app.use(cors());

app.use(express.json());


// serve frontend files
app.use(
  express.static(
    path.join(__dirname, '../client')
  )
);


// api routes
app.use('/api/orders', orderRoutes);


// health check
app.get('/api/health', (req, res) => {

  res.json({
    status: 'running',
    wsClients: websocket.getClientCount(),
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});


module.exports = app;