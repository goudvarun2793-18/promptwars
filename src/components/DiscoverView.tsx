import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Loader2, Sparkles } from 'lucide-react';
import { discoverCareers, generateRoadmap } from '../services/careerApi';
import type { CareerPathOption, DiscoveryResult, EducationStage, StudentProfile, WorkspaceTab } from '../types/career';

interface DiscoverViewProps {
  profile: StudentProfile;
  onUpdateProfile: (updater: (prev: StudentProfile) => StudentProfile) => void;
  onNavigate: (tab: WorkspaceTab) => void;
}

const STAGES: EducationStage[] = [
  'Class 10 (Completed / Choosing Stream)',
  'Class 11–12 / Intermediate',
  'College Undergrad (Year 1–2)',
  'College Undergrad (Year 3–4) / Job Ready',
];

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Applications',
  'Economics',
  'Business Studies',
  'Design & Fine Arts',
  'Literature & Writing',
  'Social Sciences',
];

const INTEREST_OPTIONS = [
  'Building Apps & Websites',
  'Solving Logic Puzzles',
  'Visual & Product Design',
  'Data & Research',
  'Hardware & Robotics',
  'Startups & Business',
  'Healthcare & Biotech',
  'Teaching & Community Impact',
];

const WORK_STYLES = [
  'Hands-on building & prototyping',
  'Visual creativity & storytelling',
  'Deep research & analytical problem solving',
  'Organizing people & business strategy',
];

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profile,
  onUpdateProfile,
  onNavigate,
}) => {
  const [stage, setStage] = useState<EducationStage>(profile.stage);
  const [subjects, setSubjects] = useState<string[]>(profile.likedSubjects);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [workStyle, setWorkStyle] = useState<string>(WORK_STYLES[0]);
  const [reflection, setReflection] = useState<string>(profile.bioConfusion);

  const [loading, setLoading] = useState(false);
  const [adoptingId, setAdoptingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiscoveryResult | null>(null);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  };

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await discoverCareers({
        stage,
        subjects,
        interests,
        workStyle,
        reflection,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate career recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdoptPath = async (path: CareerPathOption) => {
    setAdoptingId(path.id);
    setError(null);
    try {
      const generated = await generateRoadmap({
        goal: path.title,
        stage,
        currentSkills: subjects,
      });

      onUpdateProfile((prev) => ({
        ...prev,
        stage,
        careerGoal: path.title,
        streamOrDegree: generated.streamOrDegree || path.streamOrDegree,
        likedSubjects: subjects,
        interests,
        bioConfusion: reflection,
        alternativePaths: generated.alternativePaths.length
          ? generated.alternativePaths
          : path.alternativePivots,
        milestones: generated.milestones.map((m, idx) => ({
          id: `ms-${Date.now()}-${idx}`,
          phase: m.phase,
          title: m.title,
          description: m.description,
          timeframe: m.timeframe,
          deliverable: m.deliverable,
          status: idx === 0 ? 'in_progress' : 'planned',
        })),
        skills: generated.skills.map((s, idx) => ({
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
        weeklyTasks: generated.weeklyTasks.map((t, idx) => ({
          id: `wt-${Date.now()}-${idx}`,
          title: t.title,
          category: t.category,
          duration: t.duration,
          completed: false,
        })),
      }));

      onNavigate('roadmap');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not adopt career path.');
    } finally {
      setAdoptingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Discover Your Career & Stream
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Not sure what to choose after Class 10, Class 12, or during college? Share your interests and confusion—Northstar maps concrete streams, degrees, and emerging paths.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setStage('Class 10 (Completed / Choosing Stream)');
            setSubjects(['Mathematics', 'Computer Applications', 'Design & Fine Arts']);
            setInterests(['Building Apps & Websites', 'Visual & Product Design', 'Solving Logic Puzzles']);
            setReflection(
              "I just finished Class 10. Everyone tells me to take PCM for engineering, but I also love sketching interfaces and building small websites. I don't know which stream to pick or how to combine tech and design.",
            );
          }}
          className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          Fill Class 10 Example
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Assessment Form */}
        <form
          onSubmit={handleDiscover}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6"
        >
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              01. Current Education Stage
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as EducationStage)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              02. Subjects You Enjoy or Find Natural
            </p>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((subj) => {
                const active = subjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleItem(subjects, setSubjects, subj)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              03. Activities That Energize You
            </p>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(interests, setInterests, item)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              04. Preferred Work Style
            </label>
            <select
              value={workStyle}
              onChange={(e) => setWorkStyle(e.target.value)}
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              {WORK_STYLES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              05. Tell Us What Feels Unclear or Exciting
            </label>
            <textarea
              rows={4}
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
              placeholder="e.g., I don't know whether to pick PCM or Commerce, or which skills matter before college..."
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loading ? 'Analyzing Your Profile...' : 'Generate Personalized Career Paths'}</span>
          </button>
        </form>

        {/* Right: Personalized Recommendations */}
        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-4">
              <Compass className="w-8 h-8 text-blue-600" />
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Your Personalized Path Synthesis Appears Here
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
                Complete the 5-step discovery form on the left. Northstar will evaluate your subjects, curiosity patterns, and education stage to propose 3 concrete career tracks—complete with exact Class 11–12 streams, degrees, emerging outlook, and starter milestones.
              </p>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-500 dark:text-slate-400">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Stream & Degree Clarity</p>
                  <p className="mt-1">Exact subject combinations & entrance pathways</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Emerging Roles</p>
                  <p className="mt-1">Real 2026–2030 career demand without hype</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">One-Click OS Sync</p>
                  <p className="mt-1">Adopt any path to auto-build your Roadmap & Skills</p>
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-4">
              <div className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Mapping streams, degrees, and skill foundations for your profile...</span>
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
                <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded" />
                <div className="h-28 bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  Mentor Synthesis
                </p>
                <p className="mt-2 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {result.mentorSummary}
                </p>
              </div>

              {result.paths.map((path, index) => (
                <article
                  key={path.id || index}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        0{index + 1}. Recommended Career Track
                      </p>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                        {path.title}
                      </h3>
                      <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
                        Study Path: {path.streamOrDegree}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAdoptPath(path)}
                      disabled={adoptingId !== null}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      {adoptingId === path.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {adoptingId === path.id ? 'Building Roadmap...' : 'Set as My Career Goal'}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Why This Fits You
                      </p>
                      <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                        {path.matchReason}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Day in the Life & 2026–2030 Outlook
                      </p>
                      <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">
                        {path.dayInLife} {path.emergingOutlook}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Core Skills · {path.coreSkills.join(' · ')}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Alternative Pivots: {path.alternativePivots.join(' / ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                      First Milestones Preview
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {path.starterMilestones.slice(0, 4).map((m, mIdx) => (
                        <div key={mIdx} className="text-xs text-slate-700 dark:text-slate-300">
                          <span className="font-mono text-slate-400">{m.timeframe}</span> —{' '}
                          <span className="font-medium text-slate-900 dark:text-slate-100">{m.title}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
