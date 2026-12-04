import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  generateRoadmap,
  generateSkillChallenge,
  type SkillChallengePayload,
} from '../services/careerApi';
import type { MilestoneStatus, SkillItem, StudentProfile } from '../types/career';

interface RoadmapSkillsViewProps {
  profile: StudentProfile;
  onUpdateProfile: (updater: (prev: StudentProfile) => StudentProfile) => void;
  onOpenAgent: (prefill?: string) => void;
}

export const RoadmapSkillsView: React.FC<RoadmapSkillsViewProps> = ({
  profile,
  onUpdateProfile,
  onOpenAgent,
}) => {
  const [activeSubView, setActiveSubView] = useState<'roadmap' | 'skills'>('roadmap');
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestonePhase, setNewMilestonePhase] = useState('Custom Step');

  const [activeSkill, setActiveSkill] = useState<SkillItem | null>(null);
  const [challengeLoading, setChallengeLoading] = useState(false);
  const [challenge, setChallenge] = useState<SkillChallengePayload | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const cycleMilestoneStatus = (id: string) => {
    const order: MilestoneStatus[] = ['planned', 'in_progress', 'completed'];
    onUpdateProfile((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m) => {
        if (m.id !== id) return m;
        const nextStatus = order[(order.indexOf(m.status) + 1) % order.length];
        return { ...m, status: nextStatus };
      }),
    }));
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newMilestoneTitle.trim();
    if (!trimmed) return;
    onUpdateProfile((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: `m-${Date.now()}`,
          phase: newMilestonePhase,
          title: trimmed,
          description: 'Added by you to customize your personal roadmap.',
          timeframe: 'Flexible',
          deliverable: 'Self-defined checkpoint',
          status: 'planned',
        },
      ],
    }));
    setNewMilestoneTitle('');
  };

  const handleRegenerateRoadmap = async () => {
    setRegenerating(true);
    setError(null);
    try {
      const data = await generateRoadmap({
        goal: profile.careerGoal,
        stage: profile.stage,
        currentSkills: profile.skills.map((s) => `${s.name} (${s.currentLevel}%)`),
      });
      onUpdateProfile((prev) => ({
        ...prev,
        streamOrDegree: data.streamOrDegree || prev.streamOrDegree,
        alternativePaths: data.alternativePaths.length ? data.alternativePaths : prev.alternativePaths,
        milestones: data.milestones.map((m, idx) => ({
          id: `ms-${Date.now()}-${idx}`,
          phase: m.phase,
          title: m.title,
          description: m.description,
          timeframe: m.timeframe,
          deliverable: m.deliverable,
          status: idx === 0 ? 'in_progress' : 'planned',
        })),
        skills: data.skills.map((s, idx) => ({
          id: `sk-${Date.now()}-${idx}`,
          name: s.name,
          category: s.category,
          currentLevel: s.currentLevel,
          targetLevel: s.targetLevel,
          resourceTitle: s.resourceTitle,
          resourceType: s.resourceType,
          dailyFocus: s.dailyFocus,
          verifiedCount: 0,
        })),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate roadmap.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleStartSkillChallenge = async (skill: SkillItem) => {
    setActiveSkill(skill);
    setChallenge(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setChallengeLoading(true);
    setError(null);
    try {
      const res = await generateSkillChallenge({
        skillName: skill.name,
        stage: profile.stage,
        goal: profile.careerGoal,
      });
      setChallenge(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load skill challenge.');
      setActiveSkill(null);
    } finally {
      setChallengeLoading(false);
    }
  };

  const handleSubmitQuiz = () => {
    if (!challenge || !activeSkill) return;
    setQuizSubmitted(true);
    const correctCount = challenge.questions.filter(
      (q, idx) => selectedAnswers[idx] === q.correctIndex,
    ).length;
    const boost = correctCount * 6 + 4;
    onUpdateProfile((prev) => ({
      ...prev,
      skills: prev.skills.map((s) =>
        s.id === activeSkill.id
          ? {
              ...s,
              currentLevel: Math.min(s.targetLevel, s.currentLevel + boost),
              verifiedCount: s.verifiedCount + 1,
            }
          : s,
      ),
    }));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Roadmap & Skill Studio
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {profile.careerGoal} · {profile.streamOrDegree}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveSubView('roadmap')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSubView === 'roadmap'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Career Roadmap ({profile.milestones.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubView('skills')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeSubView === 'skills'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Skills & Upskilling ({profile.skills.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleRegenerateRoadmap}
            disabled={regenerating}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            <span>{regenerating ? 'Tailoring...' : 'Rebuild Roadmap with AI'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {activeSubView === 'roadmap' ? (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {profile.milestones.map((m) => {
              const statusLabel =
                m.status === 'completed'
                  ? 'Completed'
                  : m.status === 'in_progress'
                  ? 'In Progress'
                  : 'Planned';
              const statusColor =
                m.status === 'completed'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : m.status === 'in_progress'
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400';

              return (
                <div key={m.id} className="p-5 sm:p-6 flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <button
                      type="button"
                      onClick={() => cycleMilestoneStatus(m.id)}
                      aria-label={`Change status for ${m.title}`}
                      className="mt-0.5 text-slate-500 hover:text-blue-600 transition-colors shrink-0"
                    >
                      {m.status === 'completed' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : m.status === 'in_progress' ? (
                        <Clock className="w-5 h-5 text-amber-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600" />
                      )}
                    </button>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                        <span>{m.phase}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{m.timeframe}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-sans font-medium ${statusColor}`}>{statusLabel}</span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {m.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
                        {m.description}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Deliverable: <span className="font-medium text-slate-800 dark:text-slate-200">{m.deliverable}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pl-9 md:pl-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => cycleMilestoneStatus(m.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Toggle Status
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAgent(
                          `Break down my roadmap milestone "${m.title}" (${m.timeframe}) into a simple step-by-step plan I can start today.`,
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Guide Me</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddMilestone}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap gap-3 items-center"
          >
            <input
              type="text"
              value={newMilestonePhase}
              onChange={(e) => setNewMilestonePhase(e.target.value)}
              placeholder="Phase"
              className="w-40 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              placeholder="Add a custom milestone to your roadmap..."
              className="flex-1 min-w-[220px] px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Milestone</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Skill Gap List */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
            {profile.skills.map((skill) => {
              const gap = Math.max(0, skill.targetLevel - skill.currentLevel);
              const pct = Math.min(100, Math.round((skill.currentLevel / Math.max(1, skill.targetLevel)) * 100));
              return (
                <div key={skill.id} className="p-5 sm:p-6 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {skill.category} · {skill.verifiedCount} checks passed
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {skill.name}
                      </h3>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {skill.currentLevel} / {skill.targetLevel}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {gap > 0 ? `${gap} pt gap to target` : 'Target reached'}
                      </p>
                    </div>
                  </div>

                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 text-slate-600 dark:text-slate-400">
                      <p>
                        <BookOpen className="w-3.5 h-3.5 inline mr-1.5 text-slate-400" />
                        Recommended: <span className="font-medium text-slate-800 dark:text-slate-200">{skill.resourceTitle}</span> ({skill.resourceType})
                      </p>
                      <p>Daily habit: {skill.dailyFocus}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStartSkillChallenge(skill)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Practice & Verify
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Interactive AI Micro-Challenge Panel */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            {!activeSkill && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Daily Learning & Diagnostic Lab
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Click <span className="font-medium text-slate-900 dark:text-slate-100">Practice & Verify</span> on any skill to generate a 30-minute daily plan, a hands-on mini assignment, and a 3-question diagnostic quiz calibrated to your current level.
                </p>
              </div>
            )}

            {activeSkill && (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      Active Skill Practice
                    </p>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {activeSkill.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSkill(null)}
                    aria-label="Close practice panel"
                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {challengeLoading && (
                  <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    <span>Preparing custom quiz & mini-assignment...</span>
                  </div>
                )}

                {challenge && (
                  <div className="space-y-5">
                    <div className="space-y-2 text-sm">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Today&apos;s 30-Min Plan
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {challenge.todayPlan}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Hands-On Mini Assignment
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {challenge.miniAssignment}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Quick Diagnostic Check
                      </p>
                      {challenge.questions.map((q, qIdx) => (
                        <div key={qIdx} className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                            {qIdx + 1}. {q.question}
                          </p>
                          <div className="space-y-1.5">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = selectedAnswers[qIdx] === optIdx;
                              const isCorrect = q.correctIndex === optIdx;
                              let btnClass =
                                'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800';
                              if (quizSubmitted) {
                                if (isCorrect) {
                                  btnClass =
                                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300';
                                } else if (isSelected) {
                                  btnClass =
                                    'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300';
                                }
                              } else if (isSelected) {
                                btnClass =
                                  'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200';
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  disabled={quizSubmitted}
                                  onClick={() =>
                                    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                                  }
                                  className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-colors ${btnClass}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizSubmitted && (
                            <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      ))}

                      {!quizSubmitted ? (
                        <button
                          type="button"
                          onClick={handleSubmitQuiz}
                          disabled={Object.keys(selectedAnswers).length < challenge.questions.length}
                          className="w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                        >
                          Submit & Update Skill Progress
                        </button>
                      ) : (
                        <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-4 h-4" />
                            Skill progress verified and updated
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStartSkillChallenge(activeSkill)}
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Try Another Set
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
