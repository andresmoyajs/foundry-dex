import { randomUUID } from "node:crypto";
import { connectToRabbitMQ, QUEUES } from "./rabbitmq.js";

const history = [];
const clients = new Set();
const MAX_HISTORY = 100;

const publishToClients = (event) => {
  const message = `data: ${JSON.stringify(event)}\n\n`;
  clients.forEach((client) => client.write(message));
};

const startEventConsumers = async () => {
  const channel = await connectToRabbitMQ();
  QUEUES.forEach((queue) => {
    channel.consume(queue, (message) => {
      if (!message) return;
      try {
        const payload = JSON.parse(message.content.toString());
        const event = { id: randomUUID(), queue, ...payload };
        history.unshift(event);
        if (history.length > MAX_HISTORY) history.pop();
        publishToClients(event);
        channel.ack(message);
      } catch (error) {
        console.error(`Invalid event in ${queue}:`, error);
        channel.nack(message, false, false);
      }
    }, { noAck: false });
  });
};

const registerEventRoutes = (app) => {
  app.get("/api/events", (_request, response) => response.json(history));
  app.get("/api/events/stream", (request, response) => {
    response.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    });
    response.write(": connected\n\n");
    clients.add(response);
    request.on("close", () => clients.delete(response));
  });
  app.get("/api/health", (_request, response) => response.json({ status: "ok", rabbitmq: true }));
};

export { registerEventRoutes, startEventConsumers };
