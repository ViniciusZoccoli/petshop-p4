const { createApp } = require('./app');

const porta = Number(process.env.PORT) || 3000;

createApp().listen(porta, () => {
  console.log(`API Pet Shop em http://localhost:${porta}/pets`);
});
