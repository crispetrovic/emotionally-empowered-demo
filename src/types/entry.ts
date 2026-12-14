export interface Entry {
  id: string;
  userId: string;
  emotion: string;
  summary: string;
  description: string;
  location: string;
  action: string;
  timestamp: string;
  date?: string;
  isFavorite?: boolean;
  type?: 'positiveAffirmation' | 'empowermentPlan' | 'rootCause';
  createdAt?: string;
  updatedAt?: string;
  emotions?: string[];
  severity?: 'low' | 'medium' | 'high';
  empowermentPlan?: {
    goal: string;
    strengths: string;
    challenges: string;
    resources: string;
    actionSteps: string | string[];
    completedAt: string;
  };
  positiveAffirmation?: {
    currentSituation: string;
    negativeThoughts: string;
    affirmationStatement: string;
    evidence: string;
    dailyPractice: string;
    completedAt: string;
  };
  rootCause?: {
    problem: string;
    causes: string[];
    solutions: string[];
    actionPlan: string;
    completedAt: string;
  };
  rootCauseAnalysis?: {
    situation: string;
    thoughts: string;
    emotions: string;
    behavior: string;
    rootCause: string;
    whyFelt: string;
    whyImpactful: string;
    whyThink: string;
    finalRootCause: string;
    completedAt: string;
  };
} 