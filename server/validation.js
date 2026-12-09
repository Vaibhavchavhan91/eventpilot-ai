export const BUDGET_KEYS = [
  'venue',
  'food',
  'decoration',
  'entertainment',
  'photography',
  'transport',
  'miscellaneous',
  'contingency',
];

export function validateBudget(plan, totalBudget) {
  const issues = [];
  if (!plan || !plan.budgetSplit || typeof plan.budgetSplit !== 'object') {
    return ['budgetSplit object is missing.'];
  }

  let sum = 0;
  for (const key of BUDGET_KEYS) {
    const val = plan.budgetSplit[key];
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
      issues.push(`Budget category "${key}" must be a non-negative number.`);
    } else {
      sum += val;
    }
  }

  if (sum > totalBudget) {
    issues.push(`Total allocated budget (₹${sum}) exceeds user budget (₹${totalBudget}).`);
  } else if (sum !== totalBudget) {
    issues.push(`Total allocated budget (₹${sum}) must equal exact user budget (₹${totalBudget}).`);
  }

  const miscAlloc = plan.budgetSplit.miscellaneous || 0;
  if (miscAlloc > 0) {
    if (Array.isArray(plan.miscItems) && plan.miscItems.length > 0) {
      let miscSum = 0;
      for (const m of plan.miscItems) {
        if (!m || !m.item || typeof m.cost !== 'number' || !Number.isFinite(m.cost) || m.cost < 0) {
          issues.push('Each miscItems entry must have an item name and non-negative cost.');
          break;
        }
        miscSum += m.cost;
      }
      if (miscSum !== miscAlloc) {
        issues.push(`miscItems breakdown (₹${miscSum}) must equal budgetSplit.miscellaneous (₹${miscAlloc}).`);
      }
    } else if (!plan.miscNote) {
      issues.push('Miscellaneous allocation requires itemized miscItems or a clear explanation.');
    }
  }

  const contAlloc = plan.budgetSplit.contingency || 0;
  if (contAlloc > 0 && Array.isArray(plan.contingencyItems) && plan.contingencyItems.length > 0) {
    let contSum = 0;
    for (const c of plan.contingencyItems) {
      if (!c || !c.item || typeof c.cost !== 'number' || !Number.isFinite(c.cost) || c.cost < 0) {
        issues.push('Each contingencyItems entry must have an item name and non-negative cost.');
        break;
      }
      contSum += c.cost;
    }
    if (contSum !== contAlloc) {
      issues.push(`contingencyItems breakdown (₹${contSum}) must equal budgetSplit.contingency (₹${contAlloc}).`);
    }
  }

  return issues;
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hours = parseInt(m[1], 10);
  const mins = parseInt(m[2], 10);
  const period = m[3].toUpperCase();
  if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;
  if (period === 'AM' && hours === 12) hours = 0;
  if (period === 'PM' && hours !== 12) hours += 12;
  return hours * 60 + mins;
}

export function parseDurationMinutes(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return null;
  const m = durationStr.match(/(\d+)\s*(min|mins|minute|minutes|hr|hrs|hour|hours)/i);
  if (!m) return null;
  const val = parseInt(m[1], 10);
  const unit = m[2].toLowerCase();
  return unit.startsWith('h') ? val * 60 : val;
}

export function validateSchedule(schedule, guests = 50, durationDays = 1) {
  const issues = [];
  if (!Array.isArray(schedule) || schedule.length === 0) {
    return ['Schedule must be a non-empty list.'];
  }

  let prevEnd = -1;
  let setupEnd = null;
  let arrivalStart = null;
  let ceremonyStart = null;

  for (let i = 0; i < schedule.length; i++) {
    const item = schedule[i];
    if (!item.time || !item.activity || !item.duration) {
      issues.push('Every schedule item must have time, activity, and duration.');
      break;
    }

    if (durationDays === 1 && item.day && /day\s*2/i.test(item.day)) {
      issues.push('One-day event should not include Day 2 activities.');
      break;
    }

    const baseMins = parseTimeToMinutes(item.time);
    const durMins = parseDurationMinutes(item.duration);
    if (baseMins === null || durMins === null || durMins <= 0) continue;

    let dayOffset = 0;
    if (item.day) {
      const dm = item.day.match(/day\s*(\d+)/i);
      if (dm) {
        dayOffset = (parseInt(dm[1], 10) - 1) * 1440;
      }
      if (/day\s*2/i.test(item.day) && baseMins < 360) {
        // Early morning on Day 2 (e.g. 01:00 AM) is already >= 1440
      }
    } else if (prevEnd !== -1 && baseMins + dayOffset < prevEnd - 300) {
      // Midnight wraparound
      dayOffset += 1440;
    }

    const start = baseMins + dayOffset;
    const end = start + durMins;

    if (prevEnd !== -1 && start < prevEnd) {
      issues.push(`Schedule overlap detected at "${item.activity}" (${item.time}).`);
      break;
    }
    prevEnd = end;

    const act = item.activity.toLowerCase();
    if (act.includes('setup') || act.includes('decor')) {
      setupEnd = end;
    }
    if (act.includes('arrival') || act.includes('registration') || act.includes('welcome')) {
      if (arrivalStart === null) arrivalStart = start;
    }
    if (act.includes('cake') || act.includes('ceremony') || act.includes('keynote')) {
      if (ceremonyStart === null) ceremonyStart = start;
    }
  }

  if (setupEnd !== null && arrivalStart !== null && arrivalStart - setupEnd < 30) {
    issues.push('Vendor setup must finish at least 30 minutes before guest arrival.');
  }

  if (guests >= 50 && arrivalStart !== null && ceremonyStart !== null && ceremonyStart - arrivalStart < 90) {
    issues.push(`For ${guests} guests, allow at least 90 minutes between arrival and major ceremony.`);
  }

  return issues;
}

export function validateChecklist(checklist, eventDate) {
  const issues = [];
  const today = new Date().toISOString().split('T')[0];

  if (!Array.isArray(checklist) || checklist.length === 0) {
    return ['Checklist must be a non-empty list.'];
  }

  let prevDate = '';
  for (const item of checklist) {
    if (!item.task || !item.priority || !item.dueDate) {
      issues.push('Every checklist item must have task, priority, and dueDate.');
      break;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.dueDate) || item.dueDate < today || (eventDate && item.dueDate > eventDate)) {
      issues.push(`Checklist dueDate "${item.dueDate}" must be between ${today} and ${eventDate || 'eventDate'}.`);
      break;
    }
    if (prevDate && item.dueDate < prevDate) {
      issues.push('Checklist items must be sorted by dueDate ascending.');
      break;
    }
    prevDate = item.dueDate;
  }

  return issues;
}

export function validatePlanProgrammatically(plan, totalBudget, eventDate, guests = 50, durationDays = 1) {
  return [
    ...validateBudget(plan, totalBudget),
    ...validateSchedule(plan?.schedule, guests, durationDays),
    ...validateChecklist(plan?.checklist, eventDate),
  ];
}
