require('dotenv').config();

const http = require('http');

const app = require('./app');

const websocket = require('./websocket/socket');

const { setupListener } = require('./config/db');


const PORT = process.env.PORT || 3000;

const PG_CHANNEL =
  process.env.PG_CHANNEL || 'orders_channel';


async function startServer() {

  // express + websocket on same server
  const server = http.createServer(app);


  // initialize websocket
  websocket.init(server);


  // listen for postgres notifications
  await setupListener(PG_CHANNEL, (payload) => {
    websocket.broadcast(payload);
  });


  // start server
  server.listen(PORT, () => {

    console.log('');
    console.log('Realtime Order Dashboard Running');

    console.log(
      `Server: http://localhost:${PORT}`
    );

    console.log(
      `Health: http://localhost:${PORT}/api/health`
    );

    console.log(
      `Postgres Channel: ${PG_CHANNEL}`
    );

    console.log('');
  });


  // close server properly
  process.on('SIGINT', () => {

    console.log('\nShutting down server...');

    server.close(() => {

      console.log('Server closed');

      process.exit(0);
    });
  });
}


startServer().catch((err) => {

  console.error(
    'Failed to start server:',
    err.message
  );

  process.exit(1);
});