import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AgentDrawer } from './components/AgentDrawer';
import { DiscoverView } from './components/DiscoverView';
import { LaunchpadView } from './components/LaunchpadView';
import { OverviewView } from './components/OverviewView';
import { ProjectsView } from './components/ProjectsView';
import { RoadmapSkillsView } from './components/RoadmapSkillsView';
import { PRESET_PROFILES } from './data/presets';
import type { AgentProposedAction, StudentProfile, WorkspaceTab } from './types/career';

const STORAGE_KEY = 'northstar_career_os_state_v1';

const CUSTOM_BLANK_PROFILE: StudentProfile = {
  id: 'custom',
  name: 'Student Explorer',
  stage: 'Class 10 (Completed / Choosing Stream)',
  location: 'India',
  careerGoal: 'Undecided — Exploring Options',
  streamOrDegree: 'Run Career Discovery to select your stream or degree',
  bioConfusion:
    "I'm not sure what career to pick, which skills to learn, or which projects and opportunities fit my stage.",
  likedSubjects: ['Mathematics', 'Computer Applications'],
  interests: ['Building Apps & Websites'],
  alternativePaths: ['Product & UX Design', 'Applied Data Science'],
  milestones: [
    {
      id: 'c-m1',
      phase: '01. Discovery',
      title: 'Complete Career & Stream Discovery Assessment',
      description: 'Identify 3 personalized career paths suited to your interests and education stage.',
      timeframe: 'Week 1',
      deliverable: 'Chosen Career Northstar',
      status: 'in_progress',
    },
  ],
  skills: [
    {
      id: 'c-s1',
      name: 'Problem Solving & Logic',
      category: 'Foundation',
      currentLevel: 30,
      targetLevel: 80,
      resourceTitle: 'Khan Academy Logic & Computing',
      resourceType: 'Interactive Track',
      dailyFocus: 'Practice 20 minutes of structured problem solving.',
      verifiedCount: 0,
    },
  ],
  weeklyTasks: [
    {
      id: 'c-w1',
      title: 'Open Discover tab and complete the 5-step interest assessment',
      category: 'Career Clarity',
      duration: '10 min',
      completed: false,
    },
  ],
  projects: [],
  trackedOpportunities: {},
};

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'discover', label: 'Discover' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'projects', label: 'Projects' },
  { id: 'launchpad', label: 'Launchpad' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [presetKey, setPresetKey] = useState<'aarav_class10' | 'ananya_undergrad' | 'custom'>('aarav_class10');
  const [profilesByKey, setProfilesByKey] = useState<Record<string, StudentProfile>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && parsed.aarav_class10) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {
      aarav_class10: PRESET_PROFILES.aarav_class10,
      ananya_undergrad: PRESET_PROFILES.ananya_undergrad,
      custom: CUSTOM_BLANK_PROFILE,
    };
  });

  const [isDark, setIsDark] = useState<boolean>(false);
  const [agentOpen, setAgentOpen] = useState<boolean>(false);
  const [agentPrefill, setAgentPrefill] = useState<string | undefined>(undefined);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profilesByKey));
    } catch {
      // ignore quota errors
    }
  }, [profilesByKey]);

  const activeProfile = profilesByKey[presetKey] ?? PRESET_PROFILES.aarav_class10;

  const updateActiveProfile = (updater: (prev: StudentProfile) => StudentProfile) => {
    setProfilesByKey((prev) => ({
      ...prev,
      [presetKey]: updater(prev[presetKey] ?? PRESET_PROFILES.aarav_class10),
    }));
  };

  const handleOpenAgent = (prefill?: string) => {
    setAgentPrefill(prefill);
    setAgentOpen(true);
  };

  const handleApplyAgentAction = (action: AgentProposedAction) => {
    updateActiveProfile((prev) => {
      if (action.type === 'add_weekly_task') {
        return {
          ...prev,
          weeklyTasks: [
            {
              id: `agent-wt-${Date.now()}`,
              title: action.title,
              category: 'Agent Plan',
              duration: action.meta || '30 min',
              completed: false,
            },
            ...prev.weeklyTasks,
          ],
        };
      }
      if (action.type === 'add_milestone') {
        return {
          ...prev,
          milestones: [
            ...prev.milestones,
            {
              id: `agent-ms-${Date.now()}`,
              phase: 'Agent Step',
              title: action.title,
              description: action.detail,
              timeframe: action.meta || 'This Month',
              deliverable: action.detail,
              status: 'planned',
            },
          ],
        };
      }
      return {
        ...prev,
        projects: [
          {
            id: `agent-proj-${Date.now()}`,
            title: action.title,
            difficulty: 'Tailored',
            estimatedHours: '8–12 hrs',
            problemSolved: action.detail,
            techStack: action.meta
              ? action.meta.split(',').map((s) => s.trim()).filter(Boolean)
              : ['Starter Stack'],
            buildSteps: [
              { label: 'Scope core feature and folder structure', done: false },
              { label: 'Build minimal working version', done: false },
              { label: 'Document and publish on GitHub', done: false },
            ],
            openSourceIdea: 'Share template with peers in your school or college.',
            readmeDraft: `# ${action.title}\n${action.detail}`,
            status: 'idea',
          },
          ...prev.projects,
        ],
      };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 1-line brand, 5 concise single-line nav links, 1 primary action */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            Northstar
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors border-b-2 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleOpenAgent()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Career Agent</span>
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'overview' && (
          <OverviewView
            profile={activeProfile}
            activePresetKey={presetKey}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            onSwitchPreset={(key) => setPresetKey(key)}
            onUpdateProfile={updateActiveProfile}
            onNavigate={setActiveTab}
            onOpenAgent={handleOpenAgent}
          />
        )}

        {activeTab === 'discover' && (
          <DiscoverView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'roadmap' && (
          <RoadmapSkillsView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
            onOpenAgent={handleOpenAgent}
          />
        )}

        {activeTab === 'projects' && (
          <ProjectsView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
            onOpenAgent={handleOpenAgent}
          />
        )}

        {activeTab === 'launchpad' && (
          <LaunchpadView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-5 px-4 sm:px-6">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>Northstar Career OS · Personal guidance from Class 10 clarity to first job</span>
          <span>Profile state saved locally in browser</span>
        </div>
      </footer>

      <AgentDrawer
        isOpen={agentOpen}
        prefillPrompt={agentPrefill}
        profile={activeProfile}
        onClose={() => setAgentOpen(false)}
        onApplyAction={handleApplyAgentAction}
      />
    </div>
  );
}
