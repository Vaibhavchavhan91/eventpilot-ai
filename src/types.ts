export interface EventInput {
  eventType: string;
  eventDate: string;
  budget: number;
  guests: number;
  durationDays: number;
}

export type AgentName = 'MASTER MIND' | 'WORKHORSE' | "DEVIL'S ADVOCATE";
export type AgentState = 'idle' | 'working' | 'done' | 'rejected' | 'error';

export interface AgentStatus {
  name: AgentName;
  role: string;
  state: AgentState;
  detail: string;
}

export interface ActivityLogItem {
  id: string;
  agent: AgentName;
  action: string;
  timestamp: string;
  attempt?: number;
  status: 'info' | 'success' | 'warning' | 'error';
}

export interface ScheduleItem {
  day?: string;
  time: string;
  activity: string;
  duration: string;
}

export interface BudgetSplit {
  venue: number;
  food: number;
  decoration: number;
  entertainment: number;
  photography: number;
  transport: number;
  miscellaneous: number;
  contingency: number;
}

export interface ChecklistItem {
  id: string;
  task: string;
  priority: 'High' | 'Medium' | 'Low';
  dueDate: string;
  status: 'Pending' | 'Done';
}

export interface ReviewResult {
  approved: boolean;
  attempts: number;
  issues: string[];
  summary: string;
}

export interface EventPlanResponse {
  isDemo: boolean;
  strategy: {
    summary: string;
    tasks: string[];
  };
  schedule: ScheduleItem[];
  budgetSplit: BudgetSplit;
  miscItems?: { item: string; cost: number }[];
  contingencyNote?: string;
  checklist: ChecklistItem[];
  review: ReviewResult;
  activityLog: ActivityLogItem[];
  validationPassed: boolean;
}
