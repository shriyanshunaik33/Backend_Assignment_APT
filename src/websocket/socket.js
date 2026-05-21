const { Server } = require('socket.io');

let io = null;


// initialize websocket server
function init(httpServer) {

  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });


  io.on('connection', (socket) => {

    console.log(`Client connected: ${socket.id}`);


    // send a small welcome event
    socket.emit('welcome', {
      message: 'Connected to realtime order stream',
      timestamp: new Date().toISOString(),
    });


    socket.on('disconnect', (reason) => {

      console.log(
        `Client disconnected: ${socket.id}`
      );
    });
  });


  console.log('WebSocket server initialized');

  return io;
}


// send realtime updates to connected clients
function broadcast(payload) {

  if (!io) {

    console.warn(
      'WebSocket not initialized'
    );

    return;
  }


  io.emit('order_update', {
    ...payload,
    broadcastAt: new Date().toISOString(),
  });


  console.log(
    `Broadcasted ${payload.operation} event`
  );
}


// used in health route
function getClientCount() {

  return io
    ? io.engine.clientsCount
    : 0;
}


module.exports = {
  init,
  broadcast,
  getClientCount
};