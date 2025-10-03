const server = require('./app');

const PORT = 8484;

server.listen(PORT, () => {
    console.log('server is listening on ${PORT}');
    });
