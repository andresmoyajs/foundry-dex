import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { connectToRabbitMQ } from "./lib/rabbitmq.js";
import { registerEventRoutes, startEventConsumers } from "./lib/eventHub.js";
import { startSwapListener, startLiquidityListener } from "./listeners/pool.js";
import { startFaucetListener } from "./listeners/faucet.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 3001);
app.use(cors());
app.use(express.json());
registerEventRoutes(app);

const start = async () => {
  try {
    await connectToRabbitMQ();
    await Promise.all([startSwapListener(), startLiquidityListener(), startFaucetListener()]);
    await startEventConsumers();
    app.listen(port, () => console.log(`Events API listening on http://localhost:${port}`));
  } catch (error) {
    console.error("Backend startup failed:", error);
    process.exit(1);
  }
};

void start();
