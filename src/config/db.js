const { Pool, Client } = require('pg');

require('dotenv').config();


// pool used for normal API queries
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});


pool.on('error', (err) => {
  console.error('Database pool error:', err.message);
});


// separate listener connection for LISTEN / NOTIFY
async function setupListener(channel, onNotification) {

  const client = new Client({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  await client.connect();

  await client.query(`LISTEN ${channel}`);

  console.log(`Listening on channel: ${channel}`);


  // postgres sends notifications here
  client.on('notification', (msg) => {

    try {

      const payload = JSON.parse(msg.payload);

      console.log(
        `Notification received: ${payload.operation}`
      );

      onNotification(payload);

    } catch (err) {

      console.error(
        'Failed to parse notification:',
        err.message
      );
    }
  });


  // reconnect listener if connection drops
  client.on('error', (err) => {

    console.error(
      'Listener connection error:',
      err.message
    );

    console.log(
      'Reconnecting listener in 5 seconds...'
    );

    setTimeout(() => {
      setupListener(channel, onNotification);
    }, 5000);
  });

  return client;
}


module.exports = {
  pool,
  setupListener
};