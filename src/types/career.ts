export type EducationStage =
  | 'Class 10 (Completed / Choosing Stream)'
  | 'Class 11–12 / Intermediate'
  | 'College Undergrad (Year 1–2)'
  | 'College Undergrad (Year 3–4) / Job Ready';

export type WorkspaceTab = 'overview' | 'discover' | 'roadmap' | 'projects' | 'launchpad';

export type MilestoneStatus = 'completed' | 'in_progress' | 'planned';

export type ProjectStatus = 'idea' | 'building' | 'shipped';

export type ApplicationStage = 'saved' | 'preparing' | 'applied' | 'interviewing' | 'selected';

export type OpportunityCategory =
  | 'Hackathon'
  | 'Internship'
  | 'Scholarship'
  | 'Competition'
  | 'Open Source';

export interface CareerPathOption {
  id: string;
  title: string;
  streamOrDegree: string;
  matchReason: string;
  dayInLife: string;
  emergingOutlook: string;
  coreSkills: string[];
  starterMilestones: {
    phase: string;
    title: string;
    timeframe: string;
    detail: string;
  }[];
  alternativePivots: string[];
}

export interface DiscoveryResult {
  mentorSummary: string;
  paths: CareerPathOption[];
}

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  description: string;
  timeframe: string;
  deliverable: string;
  status: MilestoneStatus;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  currentLevel: number; // 0-100
  targetLevel: number; // 0-100
  resourceTitle: string;
  resourceType: string;
  dailyFocus: string;
  verifiedCount: number;
}

export interface WeeklyTask {
  id: string;
  title: string;
  category: string;
  duration: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: string;
  estimatedHours: string;
  problemSolved: string;
  techStack: string[];
  buildSteps: { label: string; done: boolean }[];
  openSourceIdea: string;
  readmeDraft: string;
  githubUrl?: string;
  status: ProjectStatus;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  eligibility: string;
  audienceTag: 'Class 10–12' | 'Undergrad' | 'All Students';
  deadline: string;
  rewardOrStipend: string;
  mode: 'Online' | 'Hybrid' | 'In-Person';
  description: string;
  requiredSkills: string[];
  applicationStage?: ApplicationStage;
}

export interface AgentProposedAction {
  type: 'add_weekly_task' | 'add_milestone' | 'add_project';
  label: string;
  title: string;
  detail: string;
  meta: string;
  applied?: boolean;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  followUpPrompts?: string[];
  proposedActions?: AgentProposedAction[];
}

export interface StudentProfile {
  id: string;
  name: string;
  avatarUrl?: string;
  stage: EducationStage;
  location: string;
  careerGoal: string;
  streamOrDegree: string;
  bioConfusion: string;
  likedSubjects: string[];
  interests: string[];
  alternativePaths: string[];
  milestones: RoadmapMilestone[];
  skills: SkillItem[];
  weeklyTasks: WeeklyTask[];
  projects: ProjectItem[];
  trackedOpportunities: Record<string, ApplicationStage>;
}
