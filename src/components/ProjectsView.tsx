import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  GitBranch,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { generateProjectBlueprint } from '../services/careerApi';
import type { ProjectItem, ProjectStatus, StudentProfile } from '../types/career';

interface ProjectsViewProps {
  profile: StudentProfile;
  onUpdateProfile: (updater: (prev: StudentProfile) => StudentProfile) => void;
  onOpenAgent: (prefill?: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  profile,
  onUpdateProfile,
  onOpenAgent,
}) => {
  const [themeInput, setThemeInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>(profile.projects[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [githubDraft, setGithubDraft] = useState('');

  const activeProject: ProjectItem | undefined =
    profile.projects.find((p) => p.id === selectedId) ?? profile.projects[0];

  const handleGenerateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const bp = await generateProjectBlueprint({
        stage: profile.stage,
        goal: profile.careerGoal,
        skills: profile.skills.map((s) => s.name),
        theme: themeInput,
      });
      const newProject: ProjectItem = {
        id: `proj-${Date.now()}`,
        title: bp.title,
        difficulty: bp.difficulty,
        estimatedHours: bp.estimatedHours,
        problemSolved: bp.problemSolved,
        techStack: bp.techStack,
        buildSteps: bp.buildSteps.map((label) => ({ label, done: false })),
        openSourceIdea: bp.openSourceIdea,
        readmeDraft: bp.readmeDraft,
        status: 'idea',
      };
      onUpdateProfile((prev) => ({
        ...prev,
        projects: [newProject, ...prev.projects],
      }));
      setSelectedId(newProject.id);
      setThemeInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate project blueprint.');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleStep = (projectId: string, stepIdx: number) => {
    onUpdateProfile((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const nextSteps = p.buildSteps.map((s, idx) =>
          idx === stepIdx ? { ...s, done: !s.done } : s,
        );
        const doneCount = nextSteps.filter((s) => s.done).length;
        const nextStatus: ProjectStatus =
          doneCount === nextSteps.length && nextSteps.length > 0
            ? 'shipped'
            : doneCount > 0
            ? 'building'
            : p.status;
        return { ...p, buildSteps: nextSteps, status: nextStatus };
      }),
    }));
  };

  const handleStatusChange = (projectId: string, status: ProjectStatus) => {
    onUpdateProfile((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, status } : p)),
    }));
  };

  const handleSaveGithubUrl = (projectId: string, url: string) => {
    const trimmed = url.trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed)) return;
    onUpdateProfile((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, githubUrl: trimmed } : p)),
    }));
  };

  const handleCopyReadme = async (proj: ProjectItem) => {
    try {
      await navigator.clipboard.writeText(proj.readmeDraft);
      setCopiedId(proj.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Build & Showcase Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Turn classroom knowledge into real proof. Generate stage-matched project blueprints, track build steps, and prepare your GitHub showcase.
          </p>
        </div>

        <form onSubmit={handleGenerateProject} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={themeInput}
            onChange={(e) => setThemeInput(e.target.value)}
            placeholder="Optional theme (e.g. climate, study, finance)..."
            className="w-64 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{generating ? 'Designing Blueprint...' : 'Generate AI Project Idea'}</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {profile.projects.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <Code2 className="w-8 h-8 text-blue-600 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            No projects in your studio yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Generate your first AI project blueprint above to turn your current skills into a portfolio build.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Project Selector List */}
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {profile.projects.map((proj) => {
              const isSelected = activeProject?.id === proj.id;
              const doneSteps = proj.buildSteps.filter((s) => s.done).length;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(proj.id);
                    setGithubDraft(proj.githubUrl ?? '');
                  }}
                  className={`w-full text-left p-5 transition-colors ${
                    isSelected
                      ? 'bg-blue-50/60 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span>{proj.difficulty} · {proj.estimatedHours}</span>
                    <span
                      className={
                        proj.status === 'shipped'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : proj.status === 'building'
                          ? 'text-amber-700 dark:text-amber-400 font-semibold'
                          : 'text-slate-500'
                      }
                    >
                      {proj.status === 'shipped' ? 'Shipped' : proj.status === 'building' ? 'Building' : 'Idea'}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {proj.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {doneSteps} / {proj.buildSteps.length} steps · {proj.techStack.join(' · ')}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right: Active Project Workspace */}
          {activeProject && (
            <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5 max-w-2xl">
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {activeProject.difficulty} · {activeProject.estimatedHours} · {activeProject.techStack.join(' / ')}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50">
                    {activeProject.title}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {activeProject.problemSolved}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Project status"
                    value={activeProject.status}
                    onChange={(e) =>
                      handleStatusChange(activeProject.id, e.target.value as ProjectStatus)
                    }
                    className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <option value="idea">Status: Idea</option>
                    <option value="building">Status: Building</option>
                    <option value="shipped">Status: Shipped</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAgent(
                        `Help me architect and debug the next step for my project "${activeProject.title}" using ${activeProject.techStack.join(', ')}.`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-950 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ask Mentor</span>
                  </button>
                </div>
              </div>

              {/* Build Checklist */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  01. Step-by-Step Build Plan
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeProject.buildSteps.map((step, idx) => (
                    <div key={idx} className="py-2.5 flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleStep(activeProject.id, idx)}
                        aria-label={`Toggle step ${idx + 1}`}
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0 ${
                          step.done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-blue-600'
                        }`}
                      >
                        {step.done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <span
                        className={`text-sm ${
                          step.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Open Source & GitHub Showcase */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>Open-Source Extension Opportunity</span>
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeProject.openSourceIdea}
                  </p>
                  <div className="pt-2 flex gap-2">
                    <input
                      type="url"
                      value={githubDraft || activeProject.githubUrl || ''}
                      onChange={(e) => setGithubDraft(e.target.value)}
                      placeholder="https://github.com/username/repo"
                      className="flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveGithubUrl(
                          activeProject.id,
                          githubDraft || activeProject.githubUrl || '',
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                    >
                      Save Repo
                    </button>
                    {activeProject.githubUrl && /^https?:\/\//i.test(activeProject.githubUrl) && (
                      <a
                        href={activeProject.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open GitHub repository"
                        className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Portfolio & GitHub README Draft
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyReadme(activeProject)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedId === activeProject.id ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre className="p-3.5 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeProject.readmeDraft}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
