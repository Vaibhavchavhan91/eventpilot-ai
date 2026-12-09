import test from 'node:test';
import assert from 'node:assert/strict';
import { validateBudget, validateSchedule, validateChecklist } from './validation.js';

const baseBudget = {
  venue: 40000,
  food: 45000,
  decoration: 18000,
  entertainment: 15000,
  photography: 12000,
  transport: 8000,
  miscellaneous: 4000,
  contingency: 8000,
}; // sum = 150000

test('Budget: ₹4,000 Miscellaneous with ₹2,500 + ₹1,500 breakdown = PASS', () => {
  const issues = validateBudget(
    {
      budgetSplit: { ...baseBudget },
      miscItems: [
        { item: 'Signage', cost: 2500 },
        { item: 'First-aid', cost: 1500 },
      ],
    },
    150000
  );
  assert.equal(issues.length, 0);
});

test('Budget: ₹4,000 Miscellaneous with ₹2,500 + ₹1,000 breakdown = FAIL', () => {
  const issues = validateBudget(
    {
      budgetSplit: { ...baseBudget },
      miscItems: [
        { item: 'Signage', cost: 2500 },
        { item: 'First-aid', cost: 1000 },
      ],
    },
    150000
  );
  assert.ok(issues.some((i) => i.includes('miscItems breakdown')));
});

test('Budget: Top-level categories total ₹148,000 against ₹150,000 = FAIL', () => {
  const issues = validateBudget(
    {
      budgetSplit: { ...baseBudget, venue: 38000 },
      miscItems: [
        { item: 'Signage', cost: 2500 },
        { item: 'First-aid', cost: 1500 },
      ],
    },
    150000
  );
  assert.ok(issues.some((i) => i.includes('148000')));
});

test('Schedule: Setup < 30 mins before arrival = FAIL', () => {
  const issues = validateSchedule(
    [
      { day: 'Day 1', time: '04:00 PM', activity: 'Vendor Setup', duration: '90 mins' },
      { day: 'Day 1', time: '05:30 PM', activity: 'Guest Arrival', duration: '90 mins' },
    ],
    80,
    1
  );
  assert.ok(issues.some((i) => i.includes('30 minutes')));
});

test('Schedule: Valid Birthday Party for 80 guests = PASS', () => {
  const issues = validateSchedule(
    [
      { day: 'Day 1', time: '03:00 PM', activity: 'Venue Decor & Vendor Setup', duration: '60 mins' },
      { day: 'Day 1', time: '04:30 PM', activity: 'Guest Arrival & Settling', duration: '90 mins' },
      { day: 'Day 1', time: '06:00 PM', activity: 'Cake Cutting', duration: '30 mins' },
    ],
    80,
    1
  );
  assert.equal(issues.length, 0);
});

test('Checklist: Unsorted dueDates = FAIL, Sorted = PASS', () => {
  const failIssues = validateChecklist(
    [
      { task: 'B', priority: 'High', dueDate: '2026-12-20' },
      { task: 'A', priority: 'High', dueDate: '2026-12-15' },
    ],
    '2026-12-23'
  );
  assert.ok(failIssues.some((i) => i.includes('sorted')));

  const passIssues = validateChecklist(
    [
      { task: 'A', priority: 'High', dueDate: '2026-12-15' },
      { task: 'B', priority: 'High', dueDate: '2026-12-20' },
    ],
    '2026-12-23'
  );
  assert.equal(passIssues.length, 0);
});
