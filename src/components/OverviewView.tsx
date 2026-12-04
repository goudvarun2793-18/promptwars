import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Compass,
  Moon,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { OPPORTUNITIES_CATALOG } from '../data/presets';
import { generateRoadmap } from '../services/careerApi';
import type { StudentProfile, WorkspaceTab } from '../types/career';

interface OverviewViewProps {
  profile: StudentProfile;
  activePresetKey: string;
  isDark: boolean;
  onToggleTheme: () => void;
  onSwitchPreset: (key: 'aarav_class10' | 'ananya_undergrad' | 'custom') => void;
  onUpdateProfile: (updater: (prev: StudentProfile) => StudentProfile) => void;
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenAgent: (prefill?: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  profile,
  activePresetKey,
  isDark,
  onToggleTheme,
  onSwitchPreset,
  onUpdateProfile,
  onNavigate,
  onOpenAgent,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [refreshingPlan, setRefreshingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const completedMilestones = profile.milestones.filter((m) => m.status === 'completed').length;
  const totalMilestones = profile.milestones.length;

  const avgSkillReadiness = profile.skills.length
    ? Math.round(
        profile.skills.reduce((acc, s) => acc + Math.min(100, (s.currentLevel / Math.max(1, s.targetLevel)) * 100), 0) /
          profile.skills.length,
      )
    : 0;

  const shippedProjects = profile.projects.filter((p) => p.status === 'shipped').length;
  const activeProjects = profile.projects.length;
  const trackedCount = Object.keys(profile.trackedOpportunities).length;

  const nextMilestone =
    profile.milestones.find((m) => m.status === 'in_progress') ??
    profile.milestones.find((m) => m.status === 'planned');

  const upcomingOpportunities = OPPORTUNITIES_CATALOG.filter((opp) => {
    if (profile.stage.includes('Class 10') || profile.stage.includes('Class 11')) {
      return opp.audienceTag === 'Class 10–12' || opp.audienceTag === 'All Students';
    }
    return opp.audienceTag === 'Undergrad' || opp.audienceTag === 'All Students';
  }).slice(0, 3);

  const handleToggleTask = (taskId: string) => {
    onUpdateProfile((prev) => ({
      ...prev,
      weeklyTasks: prev.weeklyTasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onUpdateProfile((prev) => ({
      ...prev,
      weeklyTasks: [
        {
          id: `task-${Date.now()}`,
          title: trimmed,
          category: 'Personal Goal',
          duration: '30 min',
          completed: false,
        },
        ...prev.weeklyTasks,
      ],
    }));
    setNewTaskTitle('');
  };

  const handleRefreshWeeklyPlan = async () => {
    setRefreshingPlan(true);
    setPlanError(null);
    try {
      const data = await generateRoadmap({
        goal: profile.careerGoal,
        stage: profile.stage,
        currentSkills: profile.skills.map((s) => `${s.name} (${s.currentLevel}%)`),
      });
      onUpdateProfile((prev) => ({
        ...prev,
        weeklyTasks: data.weeklyTasks.map((t, idx) => ({
          id: `ai-task-${Date.now()}-${idx}`,
          title: t.title,
          category: t.category,
          duration: t.duration,
          completed: false,
        })),
      }));
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Could not refresh weekly plan.');
    } finally {
      setRefreshingPlan(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Workspace Demo Toolbar — below top bar per Top Bar Contract */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Live Journey Mode:</span>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => onSwitchPreset('aarav_class10')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activePresetKey === 'aarav_class10'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Aarav · Class 10
            </button>
            <button
              type="button"
              onClick={() => onSwitchPreset('ananya_undergrad')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activePresetKey === 'ananya_undergrad'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Ananya · 2nd Yr B.Tech
            </button>
            <button
              type="button"
              onClick={() => onSwitchPreset('custom')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activePresetKey === 'custom'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Custom Profile
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span>{isDark ? 'Light Surface' : 'Dark Surface'}</span>
        </button>
      </div>

      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {profile.avatarUrl && !avatarFailed ? (
                <img
                  src={profile.avatarUrl}
                  alt={`${profile.name} portrait`}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-blue-600/10 text-blue-700 dark:text-blue-400 flex items-center justify-center font-display font-semibold text-base shrink-0">
                  {profile.name
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {profile.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {profile.stage} · {profile.location}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                Active Career Northstar
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {profile.careerGoal}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Recommended path: <span className="font-medium text-slate-900 dark:text-slate-100">{profile.streamOrDegree}</span>
              </p>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              “{profile.bioConfusion}”
            </p>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4" />
              <span>Run Career Discovery</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAgent(
                  `I am at ${profile.stage} aiming for ${profile.careerGoal}. What should I focus on in the next 7 days?`,
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Ask My Career Agent</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[220px] bg-slate-100 dark:bg-slate-800">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/career_compass_hero_1796378242676.jpg"
                alt="Architectural career navigation pathway blueprint"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-blue-50 dark:from-slate-800 dark:to-slate-900">
                <Compass className="w-10 h-10 text-blue-600 mb-3" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Connected Career Blueprint
                </p>
              </div>
            )}
          </div>
          <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs text-slate-500 dark:text-slate-400">Next Active Milestone</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {nextMilestone ? nextMilestone.title : 'All current milestones complete'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Open Roadmap</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Roadmap Milestones</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {completedMilestones} / {totalMilestones}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Stages completed</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Skill Target Progress</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {avgSkillReadiness}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Across {profile.skills.length} core skills</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Portfolio Projects</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {shippedProjects} / {activeProjects}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Shipped to showcase</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tracked Opportunities</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {trackedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Hackathons & internships</p>
        </div>
      </section>

      {/* Main Two-Column Action Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Proactive Weekly Action Plan */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                01. Weekly Career Action Plan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bite-sized steps tailored to your current stage and goal
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefreshWeeklyPlan}
              disabled={refreshingPlan}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingPlan ? 'animate-spin' : ''}`} />
              <span>{refreshingPlan ? 'Adapting Plan...' : 'Regenerate with AI'}</span>
            </button>
          </div>

          {planError && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {planError}
            </div>
          )}

          <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
            {profile.weeklyTasks.map((task) => (
              <div key={task.id} className="py-3.5 flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleTask(task.id)}
                  aria-label={`Mark ${task.title} as ${task.completed ? 'incomplete' : 'complete'}`}
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0 ${
                    task.completed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 dark:border-slate-600 hover:border-blue-600'
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5" />}
                </button>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm ${
                      task.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-200 font-medium'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {task.category} · {task.duration}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddTask} className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a personal action item for this week..."
              className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Right: Matched Opportunities & Alternative Pathways */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  02. Matched Opportunities
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Eligible for {profile.stage.split('(')[0].trim()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('launchpad')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                View All
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
              {upcomingOpportunities.map((opp) => {
                const trackedStage = profile.trackedOpportunities[opp.id];
                return (
                  <div key={opp.id} className="py-3.5 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {opp.title}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                        {opp.deadline}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {opp.category} · {opp.mode} · {opp.rewardOrStipend}
                    </p>
                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {trackedStage ? `Status: ${trackedStage}` : 'Not tracked yet'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('launchpad')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <Calendar className="w-3 h-3" />
                        <span>Inspect Fit</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                03. Alternative Career Pivots
              </h2>
              <UserCheck className="w-4 h-4 text-slate-400" />
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Paths you can branch into without losing your current foundation:
            </p>
            <ul className="mt-3 space-y-2">
              {profile.alternativePaths.map((alt) => (
                <li
                  key={alt}
                  className="text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  <span>{alt}</span>
                  <button
                    type="button"
                    onClick={() => onOpenAgent(`How does "${alt}" compare with "${profile.careerGoal}" for my current stage?`)}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Compare
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
