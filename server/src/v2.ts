import express from "express";
import { createV2Container } from "./main/v2";

// Lightweight local deployment: no legacy MySQL composition root is imported.
const runtime = createV2Container();
const app = express();
app.use("/v2", runtime.router);
app.use((_req, res) => {
  res
    .status(404)
    .json({ success: false, code: 404, message: "Endpoint not found" });
});
void runtime
  .initialize()
  .catch(() => console.warn("V2 authentication is awaiting PostgreSQL"));
const server = app.listen(Number(process.env.PORT ?? "3001"), "0.0.0.0", () =>
  console.log(
    `Scoring v2: http://0.0.0.0:${process.env.PORT ?? "3001"}/v2/docs/`,
  ),
);
let stopping = false;
/** Stop accepting requests, then release database resources once. */
const close = () => {
  if (stopping) return;
  stopping = true;
  server.close(() => {
    void runtime.close().finally(() => process.exit(0));
  });
  // Long-lived change streams would keep close() waiting; end remaining connections after a grace period.
  setTimeout(() => server.closeAllConnections(), 5000).unref();
};
process.on("SIGTERM", close);
process.on("SIGINT", close);
