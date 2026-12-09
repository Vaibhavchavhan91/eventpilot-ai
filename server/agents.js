import { GoogleGenAI } from '@google/genai';
import { validatePlanProgrammatically } from './validation.js';

export { validatePlanProgrammatically };

function nowTime() {
  return new Date().toLocaleTimeString('en-US', { hour12: false });
}

function parseJsonResponse(text) {
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  return JSON.parse(cleaned);
}

async function callGeminiWithTimeout(ai, model, contents, timeoutMs = 25000, maxRetries = 2) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await ai.models.generateContent({
        model,
        contents,
        config: { abortSignal: controller.signal },
      });
      if (!res || !res.text) {
        throw new Error('Empty response from Gemini API.');
      }
      return parseJsonResponse(res.text);
    } catch (err) {
      const msg = err?.message || '';
      const status = err?.status || err?.code;
      const isRetryable = status === 429 || status === 503 || msg.includes('429') || msg.includes('503');
      if (isRetryable && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      if (err.name === 'AbortError') {
        throw new Error(`Gemini API request timed out after ${timeoutMs / 1000}s.`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

function shiftDate(dateStr, daysOffset) {
  const target = new Date(dateStr + 'T00:00:00');
  target.setDate(target.getDate() + daysOffset);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const clamped = target < today ? today : target;
  return clamped.toISOString().split('T')[0];
}

function buildDemoSchedule(eventType, durationDays = 1) {
  const lower = eventType.toLowerCase();

  if (lower.includes('hackathon')) {
    const day1 = [
      { day: 'Day 1', time: '08:30 AM', activity: 'Registration, ID Badges & Wi-Fi/Power Check', duration: '60 mins' },
      { day: 'Day 1', time: '09:30 AM', activity: 'Opening Keynote, Problem Statements & Rules', duration: '60 mins' },
      { day: 'Day 1', time: '10:30 AM', activity: 'Team Formation & Hacking Kickoff', duration: '150 mins' },
      { day: 'Day 1', time: '01:00 PM', activity: 'Lunch & Continuous Hydration Station Open', duration: '60 mins' },
      { day: 'Day 1', time: '02:00 PM', activity: 'Mentor Check-ins & Architecture Review', duration: '180 mins' },
      { day: 'Day 1', time: '05:00 PM', activity: 'Evening Snacks, Coffee & Progress Milestone 1', duration: '60 mins' },
      { day: 'Day 1', time: '08:00 PM', activity: 'Dinner & Technical Support Desk', duration: '60 mins' },
    ];
    if (durationDays >= 2) {
      day1.push(
        { day: 'Day 1 Night', time: '11:00 PM', activity: 'Midnight Snacks, Coffee & Mentor Round 2', duration: '120 mins' },
        { day: 'Day 2', time: '01:00 AM', activity: 'Overnight Hacking, Security & Emergency Support Active', duration: '180 mins' },
        { day: 'Day 2', time: '04:00 AM', activity: 'Rest Breaks, Hydration & Progress Milestone 2', duration: '120 mins' },
        { day: 'Day 2', time: '07:30 AM', activity: 'Breakfast & Final Technical Support', duration: '60 mins' },
        { day: 'Day 2', time: '09:30 AM', activity: 'Code Freeze & Repo Submission', duration: '30 mins' },
        { day: 'Day 2', time: '10:00 AM', activity: 'Project Demos & Judging', duration: '150 mins' },
        { day: 'Day 2', time: '12:30 PM', activity: 'Awards Ceremony & Closing', duration: '60 mins' }
      );
    }
    return day1;
  }

  if (lower.includes('birthday')) {
    return [
      { day: 'Day 1', time: '03:00 PM', activity: 'Venue Decor & Vendor Setup', duration: '60 mins' },
      { day: 'Day 1', time: '04:30 PM', activity: 'Guest Arrival, Welcome Drinks & Settling', duration: '90 mins' },
      { day: 'Day 1', time: '06:00 PM', activity: 'Party Games & Icebreaker Activities', duration: '45 mins' },
      { day: 'Day 1', time: '06:45 PM', activity: 'Cake Cutting & Birthday Song', duration: '30 mins' },
      { day: 'Day 1', time: '07:15 PM', activity: 'Photography & Group Portraits', duration: '30 mins' },
      { day: 'Day 1', time: '07:45 PM', activity: 'Dinner, Food & Refreshments', duration: '60 mins' },
      { day: 'Day 1', time: '08:45 PM', activity: 'Music, Dance & Celebrations', duration: '60 mins' },
      { day: 'Day 1', time: '09:45 PM', activity: 'Return Gifts & Farewell', duration: '30 mins' },
    ];
  }

  if (lower.includes('conference')) {
    return [
      { day: 'Day 1', time: '08:30 AM', activity: 'Registration, Badges & Morning Coffee', duration: '60 mins' },
      { day: 'Day 1', time: '09:30 AM', activity: 'Opening Keynote Address', duration: '60 mins' },
      { day: 'Day 1', time: '10:30 AM', activity: 'Panel Discussion & Q&A', duration: '90 mins' },
      { day: 'Day 1', time: '12:00 PM', activity: 'Networking Lunch', duration: '60 mins' },
      { day: 'Day 1', time: '01:00 PM', activity: 'Breakout Workshops & Technical Tracks', duration: '150 mins' },
      { day: 'Day 1', time: '03:30 PM', activity: 'Tea/Coffee Break & Expo Booths', duration: '45 mins' },
      { day: 'Day 1', time: '04:15 PM', activity: 'Closing Keynote & Networking Reception', duration: '75 mins' },
    ];
  }

  if (lower.includes('wedding')) {
    return [
      { day: 'Day 1', time: '09:00 AM', activity: 'Venue & Floral Decor Inspection', duration: '60 mins' },
      { day: 'Day 1', time: '10:00 AM', activity: 'Guest Welcome & Refreshments', duration: '45 mins' },
      { day: 'Day 1', time: '10:45 AM', activity: 'Wedding Ceremony & Rituals', duration: '120 mins' },
      { day: 'Day 1', time: '12:45 PM', activity: 'Couple & Family Photography', duration: '45 mins' },
      { day: 'Day 1', time: '01:30 PM', activity: 'Wedding Feast & Dining', duration: '90 mins' },
      { day: 'Day 1', time: '03:00 PM', activity: 'Music, Celebrations & Farewell', duration: '60 mins' },
    ];
  }

  return [
    { day: 'Day 1', time: '09:00 AM', activity: 'Venue Setup & Vendor Check-in', duration: '60 mins' },
    { day: 'Day 1', time: '10:00 AM', activity: 'Guest Registration & Welcome Drinks', duration: '45 mins' },
    { day: 'Day 1', time: '10:45 AM', activity: `Opening Keynote / ${eventType} Kickoff`, duration: '45 mins' },
    { day: 'Day 1', time: '11:30 AM', activity: 'Main Session & Interactive Activities', duration: '120 mins' },
    { day: 'Day 1', time: '01:30 PM', activity: 'Lunch & Networking', duration: '60 mins' },
    { day: 'Day 1', time: '02:30 PM', activity: 'Afternoon Program & Entertainment', duration: '120 mins' },
    { day: 'Day 1', time: '04:30 PM', activity: 'Closing Remarks & Feedback', duration: '30 mins' },
  ];
}

function buildDemoPlan(input) {
  const { eventType, eventDate, budget, guests, durationDays = 1 } = input;
  const venue = Math.round(budget * 0.28);
  const food = Math.round(budget * 0.30);
  const decoration = Math.round(budget * 0.12);
  const entertainment = Math.round(budget * 0.10);
  const photography = Math.round(budget * 0.07);
  const transport = Math.round(budget * 0.05);
  const miscellaneous = Math.round(budget * 0.03);
  const contingency =
    budget - (venue + food + decoration + entertainment + photography + transport + miscellaneous);

  const strategy = {
    summary: `[DEMO MODE] Strategic plan for ${eventType} on ${eventDate} for ${guests} guests within ₹${budget.toLocaleString('en-IN')}.`,
    tasks: [
      `Secure venue for ${guests} guests`,
      'Plan catering & refreshments within 30% budget',
      'Design event schedule with zero time overlaps',
      'Create prioritized pre-event & day-of checklist',
    ],
  };

  const schedule = buildDemoSchedule(eventType, durationDays);

  const budgetSplit = {
    venue,
    food,
    decoration,
    entertainment,
    photography,
    transport,
    miscellaneous,
    contingency,
  };

  const isBirthday = eventType.toLowerCase().includes('birthday');
  const checklist = (
    isBirthday
      ? [
          { id: 'c1', task: `Book ${eventType} venue for ${guests} guests (Venue: ₹${venue.toLocaleString('en-IN')})`, priority: 'High', dueDate: shiftDate(eventDate, -14), status: 'Pending' },
          { id: 'c2', task: `Send invitations and track RSVPs for ${guests} guests`, priority: 'High', dueDate: shiftDate(eventDate, -10), status: 'Pending' },
          { id: 'c3', task: 'Collect guest dietary restrictions & allergies', priority: 'High', dueDate: shiftDate(eventDate, -7), status: 'Pending' },
          { id: 'c4', task: `Order birthday cake & finalize catering menu (Food: ₹${food.toLocaleString('en-IN')})`, priority: 'High', dueDate: shiftDate(eventDate, -5), status: 'Pending' },
          { id: 'c5', task: `Confirm theme decoration & balloon setup (Decoration: ₹${decoration.toLocaleString('en-IN')})`, priority: 'Medium', dueDate: shiftDate(eventDate, -3), status: 'Pending' },
          { id: 'c6', task: `Confirm DJ & party games (Entertainment: ₹${entertainment.toLocaleString('en-IN')})`, priority: 'Medium', dueDate: shiftDate(eventDate, -2), status: 'Pending' },
          { id: 'c7', task: `Confirm event photographer (Photography: ₹${photography.toLocaleString('en-IN')})`, priority: 'Medium', dueDate: shiftDate(eventDate, -1), status: 'Pending' },
        ]
      : [
          { id: 'c1', task: `Book ${eventType} venue for ${guests} guests (Venue: ₹${venue.toLocaleString('en-IN')})`, priority: 'High', dueDate: shiftDate(eventDate, -14), status: 'Pending' },
          { id: 'c2', task: `Finalize catering menu & headcount (Food: ₹${food.toLocaleString('en-IN')})`, priority: 'High', dueDate: shiftDate(eventDate, -7), status: 'Pending' },
          { id: 'c3', task: 'Confirm AV, internet, power backup & stage setup', priority: 'Medium', dueDate: shiftDate(eventDate, -3), status: 'Pending' },
          { id: 'c4', task: `Confirm photography (₹${photography.toLocaleString('en-IN')}) & transport (₹${transport.toLocaleString('en-IN')})`, priority: 'Medium', dueDate: shiftDate(eventDate, -1), status: 'Pending' },
          { id: 'c5', task: 'Prepare emergency contingency kit & registration desk', priority: 'Low', dueDate: eventDate, status: 'Pending' },
        ]
  ).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const miscItems = [
    { item: 'Badges, stationery & signage', cost: Math.round(miscellaneous * 0.5) },
    { item: 'First-aid & sanitation supplies', cost: miscellaneous - Math.round(miscellaneous * 0.5) },
  ];

  const activityLog = [
    { id: 'l1', agent: 'MASTER MIND', action: `[DEMO] Analyzed ${eventType} requirements and assigned 4 tasks to Workhorse.`, timestamp: nowTime(), status: 'info' },
    { id: 'l2', agent: 'WORKHORSE', action: `[DEMO] Generated schedule, exact ₹${budget.toLocaleString('en-IN')} budget split, and 5 checklist items.`, timestamp: nowTime(), attempt: 1, status: 'info' },
    { id: 'l3', agent: "DEVIL'S ADVOCATE", action: '[DEMO] Verified budget sum, guest capacity, schedule conflicts, and contingency.', timestamp: nowTime(), attempt: 1, status: 'success' },
  ];

  return {
    isDemo: true,
    strategy,
    schedule,
    budgetSplit,
    miscItems,
    contingencyNote: 'Reserved for unexpected vendor overruns or emergency guest needs.',
    checklist,
    review: {
      approved: true,
      attempts: 1,
      issues: [],
      summary: '[DEMO MODE] All programmatic and logical checks passed.',
    },
    activityLog,
    validationPassed: true,
  };
}

export async function orchestrateEventPlan(input) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return buildDemoPlan(input);
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const model = 'gemini-3.5-flash-lite';
  const activityLog = [];

  // 1. MASTER MIND – Strategist
  const masterPrompt = `You are MASTER MIND, an expert AI Event Strategist.
Event Type: ${input.eventType}
Event Date: ${input.eventDate}
Duration: ${input.durationDays || 1} day(s)
Total Budget: ₹${input.budget} INR
Guests: ${input.guests}

Break down the event requirements into clear strategic tasks for WORKHORSE.
Return ONLY valid JSON:
{
  "summary": "short strategy summary",
  "tasks": ["task 1", "task 2", "task 3", "task 4"]
}`;

  const strategy = await callGeminiWithTimeout(ai, model, masterPrompt);
  activityLog.push({
    id: `log-${activityLog.length + 1}`,
    agent: 'MASTER MIND',
    action: `Defined strategy and assigned ${strategy.tasks?.length || 0} tasks to Workhorse.`,
    timestamp: nowTime(),
    status: 'info',
  });

  // 2 & 3. WORKHORSE + DEVIL'S ADVOCATE Loop (max 3 attempts)
  let currentPlan = null;
  let review = { approved: false, attempts: 0, issues: [], summary: '' };
  let validationPassed = false;
  let feedback = '';

  const today = new Date().toISOString().split('T')[0];
  for (let attempt = 1; attempt <= 3; attempt++) {
    const workhorsePrompt = `You are WORKHORSE, an AI Event Executor.
Event Type: ${input.eventType}
Event Date: ${input.eventDate}
Duration: ${input.durationDays || 1} day(s)
Today's Date: ${today}
Exact Total Budget: ${input.budget} INR (MUST sum to EXACTLY ${input.budget}, integer values only, never exceed ${input.budget})
Guests: ${input.guests}
Strategy Tasks: ${JSON.stringify(strategy.tasks)}
All checklist dueDates MUST be YYYY-MM-DD between ${today} and ${input.eventDate} (never before ${today} and never after ${input.eventDate}).
For multi-day events or hackathons, include Day 1 / Day 2 labels and overnight coverage (mentor check-ins, progress milestones, continuous food/snacks/coffee/hydration, tech support, security/emergency support, rest breaks, code freeze).
Break miscellaneous into itemized miscItems and justify contingency in contingencyNote.
${feedback ? `CORRECTIONS REQUIRED FROM DEVIL'S ADVOCATE:\n${feedback}` : ''}

Return ONLY valid JSON:
{
  "schedule": [{"day": "Day 1", "time": "09:00 AM", "activity": "...", "duration": "60 mins"}],
  "budgetSplit": {
    "venue": 0,
    "food": 0,
    "decoration": 0,
    "entertainment": 0,
    "photography": 0,
    "transport": 0,
    "miscellaneous": 0,
    "contingency": 0
  },
  "miscItems": [{"item": "...", "cost": 0}],
  "contingencyNote": "...",
  "checklist": [{"id": "1", "task": "...", "priority": "High", "dueDate": "${input.eventDate}", "status": "Pending"}]
}`;

    currentPlan = await callGeminiWithTimeout(ai, model, workhorsePrompt);

    activityLog.push({
      id: `log-${activityLog.length + 1}`,
      agent: 'WORKHORSE',
      action: `Generated schedule, budget split, and checklist.`,
      timestamp: nowTime(),
      attempt,
      status: 'info',
    });

    const programmaticIssues = validatePlanProgrammatically(
      currentPlan,
      input.budget,
      input.eventDate,
      input.guests,
      input.durationDays || 1
    );

    const devilPrompt = `You are DEVIL'S ADVOCATE, a strict AI Event Reviewer.
ACCOUNTING RULE:
- budgetSplit contains the top-level category allocations and MUST sum to EXACTLY ${input.budget} INR.
- miscItems is a BREAKDOWN INSIDE budgetSplit.miscellaneous (sum(miscItems) == budgetSplit.miscellaneous). NEVER add miscItems to the top-level budget total again.

Check this plan for:
1. Budget accuracy (top-level budgetSplit == ${input.budget} INR; miscItems == budgetSplit.miscellaneous).
2. Missing essential tasks for ${input.eventType} with ${input.guests} guests.
3. Schedule conflicts, 30-min vendor setup buffer before arrival, and 90-min settling before major ceremony for >=50 guests.
4. Guest capacity, contingency adequacy, and valid sorted checklist dueDates.

Programmatic validation issues found: ${JSON.stringify(programmaticIssues)}
Plan: ${JSON.stringify(currentPlan)}

Return ONLY valid JSON:
{
  "approved": true/false,
  "issues": ["issue 1", "..."],
  "summary": "short review verdict"
}`;

    const devilReview = await callGeminiWithTimeout(ai, model, devilPrompt);

    const allIssues = [...programmaticIssues, ...(devilReview.issues || [])];
    const isApproved = programmaticIssues.length === 0 && Boolean(devilReview.approved);

    review = {
      approved: isApproved,
      attempts: attempt,
      issues: isApproved ? [] : allIssues,
      summary: devilReview.summary || (isApproved ? 'Plan approved.' : 'Plan rejected.'),
    };

    validationPassed = programmaticIssues.length === 0;

    activityLog.push({
      id: `log-${activityLog.length + 1}`,
      agent: "DEVIL'S ADVOCATE",
      action: isApproved
        ? 'Approved plan after verifying budget, schedule, and capacity.'
        : `Rejected plan (${allIssues.length} issue(s)): ${allIssues[0] || 'Needs revision'}`,
      timestamp: nowTime(),
      attempt,
      status: isApproved ? 'success' : 'warning',
    });

    if (isApproved) {
      break;
    }

    feedback = allIssues.join('\n');
  }

  return {
    isDemo: false,
    strategy,
    schedule: currentPlan.schedule,
    budgetSplit: currentPlan.budgetSplit,
    miscItems: currentPlan.miscItems || [],
    contingencyNote: currentPlan.contingencyNote || '',
    checklist: [...(currentPlan.checklist || [])].sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '')),
    review,
    activityLog,
    validationPassed,
  };
}
