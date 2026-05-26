import { Router } from "express";
import { getAgentConfigPublic, applyAgentOverrides, resetAgentOverrides, testAgentConnection } from "../lib/agent.js";
import { UpdateAgentConfigBody } from "@workspace/api-zod";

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

router.patch("/agent/config", (req, res) => {
  const parsed = UpdateAgentConfigBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid configuration values" });
  }

  const { model, temperature, maxTokens, baseUrl, apiKey, systemPrompt, reset } = parsed.data;

  if (reset) {
    resetAgentOverrides();
  } else {
    applyAgentOverrides({
      ...(model !== undefined ? { model } : {}),
      ...(temperature !== undefined ? { temperature } : {}),
      ...(maxTokens !== undefined ? { maxTokens } : {}),
      ...(baseUrl !== undefined ? { baseURL: baseUrl ?? undefined } : {}),
      ...(apiKey !== undefined ? { apiKey: apiKey ?? undefined } : {}),
      ...(systemPrompt !== undefined ? { systemPrompt: systemPrompt ?? undefined } : {}),
    });
  }

  return res.json(getAgentConfigPublic());
});

router.post("/agent/test", async (_req, res) => {
  const result = await testAgentConnection();
  return res.json(result);
});

export default router;
