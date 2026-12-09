import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { orchestrateEventPlan } from './agents.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, demoMode: !process.env.GEMINI_API_KEY });
});

app.post('/api/plan', async (req, res) => {
  try {
    const { eventType, eventDate, budget, guests, durationDays = 1 } = req.body;
    const today = new Date().toISOString().split('T')[0];

    if (!eventType || typeof eventType !== 'string' || !eventType.trim()) {
      return res.status(400).json({ error: 'Event type is required.' });
    }
    if (!eventDate || typeof eventDate !== 'string' || eventDate < today) {
      return res.status(400).json({ error: 'Event date cannot be in the past.' });
    }
    if (typeof budget !== 'number' || !Number.isFinite(budget) || budget <= 0) {
      return res.status(400).json({ error: 'Budget must be a positive number.' });
    }
    if (typeof guests !== 'number' || !Number.isInteger(guests) || guests <= 0) {
      return res.status(400).json({ error: 'Guests must be a positive integer.' });
    }
    if (typeof durationDays !== 'number' || !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 14) {
      return res.status(400).json({ error: 'Duration must be an integer between 1 and 14 days.' });
    }

    const result = await orchestrateEventPlan({
      eventType: eventType.trim(),
      eventDate,
      budget: Math.round(budget),
      guests,
      durationDays,
    });

    res.json(result);
  } catch (err) {
    console.error('Error in /api/plan:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
});

app.listen(PORT, () => {
  console.log(`EventPilot server running on http://localhost:${PORT}`);
});
