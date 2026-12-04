import type {
  AgentMessage,
  AgentProposedAction,
  DiscoveryResult,
  EducationStage,
  StudentProfile,
} from '../types/career';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export async function discoverCareers(payload: {
  stage: EducationStage;
  subjects: string[];
  interests: string[];
  workStyle: string;
  reflection: string;
}): Promise<DiscoveryResult> {
  return postJson<DiscoveryResult>('/api/career/discover', payload);
}

export interface GeneratedRoadmapPayload {
  streamOrDegree: string;
  alternativePaths: string[];
  milestones: {
    phase: string;
    title: string;
    description: string;
    timeframe: string;
    deliverable: string;
  }[];
  skills: {
    name: string;
    category: string;
    currentLevel: number;
    targetLevel: number;
    resourceTitle: string;
    resourceType: string;
    dailyFocus: string;
  }[];
  weeklyTasks: {
    title: string;
    category: string;
    duration: string;
  }[];
}

export async function generateRoadmap(payload: {
  goal: string;
  stage: string;
  currentSkills: string[];
}): Promise<GeneratedRoadmapPayload> {
  return postJson<GeneratedRoadmapPayload>('/api/career/roadmap-generate', payload);
}

export interface SkillChallengePayload {
  todayPlan: string;
  miniAssignment: string;
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export async function generateSkillChallenge(payload: {
  skillName: string;
  stage: string;
  goal: string;
}): Promise<SkillChallengePayload> {
  return postJson<SkillChallengePayload>('/api/career/skill-challenge', payload);
}

export interface ProjectBlueprintPayload {
  title: string;
  difficulty: string;
  estimatedHours: string;
  problemSolved: string;
  techStack: string[];
  buildSteps: string[];
  openSourceIdea: string;
  readmeDraft: string;
}

export async function generateProjectBlueprint(payload: {
  stage: string;
  goal: string;
  skills: string[];
  theme?: string;
}): Promise<ProjectBlueprintPayload> {
  return postJson<ProjectBlueprintPayload>('/api/career/project-blueprint', payload);
}

export interface OpportunityFitPayload {
  readinessVerdict: string;
  whyItMatters: string;
  gapsToClose: string[];
  actionChecklist: string[];
  tailoredPitch: string;
}

export async function analyzeOpportunityFit(payload: {
  studentSummary: string;
  opportunityTitle: string;
  opportunityDetails: string;
}): Promise<OpportunityFitPayload> {
  return postJson<OpportunityFitPayload>('/api/career/opportunity-fit', payload);
}

export interface ResumeTailorPayload {
  linkedinHeadline: string;
  professionalSummary: string;
  projectBullets: {
    projectName: string;
    bullets: string[];
  }[];
  profileImprovements: string[];
}

export async function tailorResume(payload: {
  targetRole: string;
  studentContext: string;
}): Promise<ResumeTailorPayload> {
  return postJson<ResumeTailorPayload>('/api/career/resume-tailor', payload);
}

export interface MockInterviewPayload {
  feedback: string;
  improvedExample: string;
  nextQuestion: string;
  focusTip: string;
}

export async function runMockInterview(payload: {
  targetRole: string;
  stage: string;
  currentQuestion?: string;
  userAnswer?: string;
}): Promise<MockInterviewPayload> {
  return postJson<MockInterviewPayload>('/api/career/mock-interview', payload);
}

export interface AgentReplyPayload {
  reply: string;
  followUpPrompts: string[];
  proposedActions: AgentProposedAction[];
}

export async function askCareerAgent(payload: {
  message: string;
  osSnapshot: string;
  history: Pick<AgentMessage, 'role' | 'text'>[];
}): Promise<AgentReplyPayload> {
  return postJson<AgentReplyPayload>('/api/career/agent', payload);
}

export function buildProfileSnapshot(profile: StudentProfile): string {
  const completedMilestones = profile.milestones.filter((m) => m.status === 'completed').map((m) => m.title);
  const activeMilestones = profile.milestones.filter((m) => m.status === 'in_progress').map((m) => m.title);
  const skillSummary = profile.skills.map((s) => `${s.name} (${s.currentLevel}/${s.targetLevel})`).join(', ');
  const projectsSummary = profile.projects.map((p) => `${p.title} [${p.status}]`).join(', ');
  const pendingTasks = profile.weeklyTasks.filter((t) => !t.completed).map((t) => t.title);

  return [
    `Name: ${profile.name}`,
    `Education Stage: ${profile.stage}`,
    `Career Goal: ${profile.careerGoal}`,
    `Academic Stream / Degree: ${profile.streamOrDegree}`,
    `Student Reflection: ${profile.bioConfusion}`,
    `Completed Milestones: ${completedMilestones.join('; ') || 'None yet'}`,
    `In-Progress Milestones: ${activeMilestones.join('; ') || 'None yet'}`,
    `Skills & Gaps: ${skillSummary || 'None added yet'}`,
    `Projects: ${projectsSummary || 'None started yet'}`,
    `Pending Weekly Tasks: ${pendingTasks.join('; ') || 'All done'}`,
    `Tracked Opportunities Count: ${Object.keys(profile.trackedOpportunities).length}`,
  ].join('\n');
}
