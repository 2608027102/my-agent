import { Router, Request, Response } from 'express';
import { AgentCore } from '../agent/core';

export function createChatRouter(agent: AgentCore): Router {
  const router = Router();

  router.post('/', async (req: Request, res: Response) => {
    const { message, sessionId = 'default' } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      const reply = await agent.processMessage(sessionId, message,
        (chunk) => res.write(`data: ${JSON.stringify({ type: 'token', content: chunk })}\n\n`),
        (chunk) => res.write(`data: ${JSON.stringify({ type: 'thinking', content: chunk })}\n\n`)
      );

      res.write(`data: ${JSON.stringify({ type: 'done', content: reply })}\n\n`);
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ type: 'error', content: err.message })}\n\n`);
    }

    res.end();
  });

  router.post('/sync', async (req: Request, res: Response) => {
    const { message, sessionId = 'default' } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'message is required' });
    }
    try {
      const reply = await agent.processMessage(sessionId, message);
      res.json({ reply, sessionId });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/clear', (req: Request, res: Response) => {
    const { sessionId = 'default' } = req.body;
    agent.context.clear(sessionId);
    res.json({ ok: true });
  });

  return router;
}
