import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { sendNotification } from "./fcm.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Optional default token for quick testing
const DEFAULT_TOKEN =
  "eYZb0AaJXjL35HURINUb31:APA91bFvENgiu4BKWmjZG-Fo85ujTArNHQNCUfQy42x8GeNepESP2_yoeUeCmAYgJHwZXk8mWC_-7Y7ivPem87jiEK7eL7CZcpus7LxinOflihioLCQfV6o";
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/send", async (req, res) => {
  try {
    const { token, title, body, data } = req.body || {};

    const effectiveToken =
      typeof token === "string" && token.trim() ? token.trim() : DEFAULT_TOKEN;
    if (!effectiveToken) {
      return res.status(400).json({
        error: "token is required and no DEFAULT_TEST_FCM_TOKEN is set",
      });
    }

    const result = await sendNotification(
      effectiveToken,
      { title, body },
      data
    );
    res.json({ success: true, messageId: result });
  } catch (err) {
    console.error("Error sending notification:", err);
    res
      .status(500)
      .json({ success: false, error: err?.message || "Unknown error" });
  }
});

// Simple test endpoint using the default token from env
app.post("/send/test", async (req, res) => {
  try {
    if (!DEFAULT_TOKEN) {
      return res.status(400).json({
        error: "Set DEFAULT_TEST_FCM_TOKEN in .env to use this endpoint",
      });
    }
    const result = await sendNotification(
      DEFAULT_TOKEN,
      {
        title: "Test",
        body: "Hello from FCM Notifier",
        url: "/caterer/order-history",
      },
      { env: "test" }
    );
    res.json({ success: true, messageId: result });
  } catch (err) {
    console.error("Error sending test notification:", err);
    res
      .status(500)
      .json({ success: false, error: err?.message || "Unknown error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`FCM Notifier API listening on http://localhost:${PORT}`);
});
