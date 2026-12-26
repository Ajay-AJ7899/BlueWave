const registerSosHandlers = (io) => {
  io.on('connection', (socket) => {
    socket.on('sos:subscribe', () => {
      socket.join('sos-admins');
    });

    socket.on('disconnect', () => {
      // Reserved for metrics or cleanup.
    });
  });
};

module.exports = {
  registerSosHandlers,
};
