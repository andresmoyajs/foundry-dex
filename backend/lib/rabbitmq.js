import amqp from "amqplib/callback_api";
let channel;
let connectionPromise;
const QUEUES = ["faucet", "swaps", "liquidity"];

const connectToRabbitMQ = async() => {
  if (channel) return channel;
  if (connectionPromise) return connectionPromise;

  connectionPromise = new Promise((resolve, reject) => {
    amqp.connect(process.env.RABBITMQ_URL, (err0, connection) => {
      if (err0) {
        connectionPromise = undefined;
        return reject(err0);
      }

      connection.createChannel((err1, ch) => {
        if (err1) {
          connectionPromise = undefined;
          return reject(err1);
        }
        channel = ch;
        Promise.all(QUEUES.map((queue) => new Promise((done, fail) => {
          ch.assertQueue(queue, { durable: true }, (error) => error ? fail(error) : done());
        }))).then(() => resolve(ch)).catch(reject);
      });
    });
  });
  return connectionPromise;
};

export { connectToRabbitMQ, channel, QUEUES };
