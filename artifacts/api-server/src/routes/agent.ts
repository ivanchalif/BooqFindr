import { Router } from "express";
import { getAgentConfigPublic } from "../lib/agent.js";

const router = Router();

router.get("/agent/config", (_req, res) => {
  try {
    const config = getAgentConfigPublic();
    return res.json(config);
  } catch (err) {
    console.error("Agent config error:", err);
    return res.status(500).json({ error: "Failed to get agent config" });
  }
});

export default router;
