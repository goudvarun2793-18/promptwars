import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  MessageSquare,
  Search,
  Send,
  Sparkles,
} from 'lucide-react';
import { OPPORTUNITIES_CATALOG } from '../data/presets';
import {
  analyzeOpportunityFit,
  buildProfileSnapshot,
  runMockInterview,
  tailorResume,
  type MockInterviewPayload,
  type OpportunityFitPayload,
  type ResumeTailorPayload,
} from '../services/careerApi';
import type {
  ApplicationStage,
  OpportunityCategory,
  OpportunityItem,
  StudentProfile,
} from '../types/career';

interface LaunchpadViewProps {
  profile: StudentProfile;
  onUpdateProfile: (updater: (prev: StudentProfile) => StudentProfile) => void;
}

const CATEGORIES: ('All' | OpportunityCategory)[] = [
  'All',
  'Hackathon',
  'Internship',
  'Scholarship',
  'Competition',
  'Open Source',
];

const PIPELINE_STAGES: ApplicationStage[] = [
  'saved',
  'preparing',
  'applied',
  'interviewing',
  'selected',
];

export const LaunchpadView: React.FC<LaunchpadViewProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [subTab, setSubTab] = useState<'opportunities' | 'pipeline' | 'identity'>('opportunities');
  const [categoryFilter, setCategoryFilter] = useState<'All' | OpportunityCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedOpp, setSelectedOpp] = useState<OpportunityItem | null>(null);
  const [fitLoading, setFitLoading] = useState(false);
  const [fitAnalysis, setFitAnalysis] = useState<OpportunityFitPayload | null>(null);
  const [fitError, setFitError] = useState<string | null>(null);

  // Resume Tailor state
  const [targetRoleInput, setTargetRoleInput] = useState(profile.careerGoal);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeData, setResumeData] = useState<ResumeTailorPayload | null>(null);
  const [resumeCopied, setResumeCopied] = useState(false);

  // Mock Interview state
  const [interviewLoading, setInterviewLoading] = useState(false);
  const [interviewState, setInterviewState] = useState<MockInterviewPayload | null>(null);
  const [interviewAnswer, setInterviewAnswer] = useState('');
  const [identityError, setIdentityError] = useState<string | null>(null);

  const filteredOpps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OPPORTUNITIES_CATALOG.filter((opp) => {
      if (categoryFilter !== 'All' && opp.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.organizer.toLowerCase().includes(q) ||
        opp.description.toLowerCase().includes(q) ||
        opp.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, searchQuery]);

  const trackedOpps = useMemo(() => {
    return OPPORTUNITIES_CATALOG.filter((opp) => Boolean(profile.trackedOpportunities[opp.id]));
  }, [profile.trackedOpportunities]);

  const handleTrackStage = (oppId: string, stage: ApplicationStage | '') => {
    onUpdateProfile((prev) => {
      const next = { ...prev.trackedOpportunities };
      if (!stage) {
        delete next[oppId];
      } else {
        next[oppId] = stage;
      }
      return { ...prev, trackedOpportunities: next };
    });
  };

  const handleInspectFit = async (opp: OpportunityItem) => {
    setSelectedOpp(opp);
    setFitAnalysis(null);
    setFitError(null);
    setFitLoading(true);
    try {
      const res = await analyzeOpportunityFit({
        studentSummary: buildProfileSnapshot(profile),
        opportunityTitle: opp.title,
        opportunityDetails: `${opp.category} by ${opp.organizer}. Eligibility: ${opp.eligibility}. Skills: ${opp.requiredSkills.join(', ')}. ${opp.description}`,
      });
      setFitAnalysis(res);
    } catch (err) {
      setFitError(err instanceof Error ? err.message : 'Unable to analyze fit.');
    } finally {
      setFitLoading(false);
    }
  };

  const handleTailorResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setResumeLoading(true);
    setIdentityError(null);
    try {
      const res = await tailorResume({
        targetRole: targetRoleInput,
        studentContext: buildProfileSnapshot(profile),
      });
      setResumeData(res);
    } catch (err) {
      setIdentityError(err instanceof Error ? err.message : 'Could not tailor resume.');
    } finally {
      setResumeLoading(false);
    }
  };

  const handleStartOrReplyInterview = async (isReply: boolean) => {
    setInterviewLoading(true);
    setIdentityError(null);
    try {
      const res = await runMockInterview({
        targetRole: targetRoleInput,
        stage: profile.stage,
        currentQuestion: isReply ? interviewState?.nextQuestion : undefined,
        userAnswer: isReply ? interviewAnswer : undefined,
      });
      setInterviewState(res);
      if (isReply) setInterviewAnswer('');
    } catch (err) {
      setIdentityError(err instanceof Error ? err.message : 'Mock interview failed.');
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleCopyResume = async () => {
    if (!resumeData) return;
    const text = [
      `LinkedIn Headline: ${resumeData.linkedinHeadline}`,
      '',
      `Summary:\n${resumeData.professionalSummary}`,
      '',
      ...resumeData.projectBullets.flatMap((pb) => [
        pb.projectName,
        ...pb.bullets.map((b) => `- ${b}`),
        '',
      ]),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setResumeCopied(true);
      setTimeout(() => setResumeCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Opportunities & Career Launchpad
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Unified discovery for hackathons, scholarships, internships, resume tailoring, and interview readiness.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('opportunities')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'opportunities'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Discover Opportunities ({OPPORTUNITIES_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pipeline')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'pipeline'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Application Tracker ({trackedOpps.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('identity')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subTab === 'identity'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Resume & Interview Prep
          </button>
        </div>
      </div>

      {subTab === 'opportunities' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hackathons, internships..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOpps.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No opportunities match your filter.
                </div>
              ) : (
                filteredOpps.map((opp) => {
                  const stage = profile.trackedOpportunities[opp.id] ?? '';
                  return (
                    <div key={opp.id} className="p-5 sm:p-6 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                            {opp.category} · {opp.audienceTag} · {opp.mode}
                          </p>
                          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {opp.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {opp.organizer} · Eligibility: {opp.eligibility}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                            Due {opp.deadline}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {opp.rewardOrStipend}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {opp.description}
                      </p>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Skills: {opp.requiredSkills.join(' · ')}
                        </span>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Track status for ${opp.title}`}
                            value={stage}
                            onChange={(e) =>
                              handleTrackStage(opp.id, e.target.value as ApplicationStage | '')
                            }
                            className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                          >
                            <option value="">Track Application...</option>
                            {PIPELINE_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st[0].toUpperCase() + st.slice(1)}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleInspectFit(opp)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Analyze Fit</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Right: AI Eligibility & Pitch Analyzer */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              {!selectedOpp && (
                <div className="space-y-3">
                  <Briefcase className="w-7 h-7 text-blue-600" />
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Eligibility & Winning Strategy Check
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Select <span className="font-medium text-slate-900 dark:text-slate-100">Analyze Fit</span> on any hackathon, scholarship, or internship. Northstar compares it against your current education stage, skills, and shipped projects to tell you honestly if you should apply now and how to stand out.
                  </p>
                </div>
              )}

              {selectedOpp && (
                <div className="space-y-4">
                  <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {selectedOpp.category} · Due {selectedOpp.deadline}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {selectedOpp.title}
                    </h2>
                  </div>

                  {fitLoading && (
                    <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      <span>Evaluating eligibility & drafting pitch...</span>
                    </div>
                  )}

                  {fitError && (
                    <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                      {fitError}
                    </div>
                  )}

                  {fitAnalysis && (
                    <div className="space-y-4 text-sm">
                      <div>
                        <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                          Readiness Verdict
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                          {fitAnalysis.readinessVerdict}
                        </p>
                        <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                          {fitAnalysis.whyItMatters}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Gaps to Close Before Applying
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                          {fitAnalysis.gapsToClose.map((g, i) => (
                            <li key={i}>{g}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Preparation Checklist
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                          {fitAnalysis.actionChecklist.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          Tailored Application Pitch
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {fitAnalysis.tailoredPitch}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'pipeline' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          {trackedOpps.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-blue-600 mx-auto" />
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Your Application Pipeline is Empty
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Head to Discover Opportunities and select a tracking status on any hackathon, scholarship, or internship to manage deadlines here.
              </p>
              <button
                type="button"
                onClick={() => setSubTab('opportunities')}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Browse Opportunities
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-5">Opportunity</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Eligibility</th>
                    <th className="py-3 px-4">Deadline</th>
                    <th className="py-3 px-5 text-right">Pipeline Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {trackedOpps.map((opp) => (
                    <tr key={opp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{opp.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{opp.organizer}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {opp.category}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {opp.audienceTag}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {opp.deadline}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <select
                          aria-label={`Update pipeline stage for ${opp.title}`}
                          value={profile.trackedOpportunities[opp.id] ?? 'saved'}
                          onChange={(e) =>
                            handleTrackStage(opp.id, e.target.value as ApplicationStage | '')
                          }
                          className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                        >
                          {PIPELINE_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st[0].toUpperCase() + st.slice(1)}
                            </option>
                          ))}
                          <option value="">Remove</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'identity' && (
        <div className="space-y-6">
          {identityError && (
            <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {identityError}
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center gap-3">
            <label htmlFor="target-role-input" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Opportunity / Role:
            </label>
            <input
              id="target-role-input"
              type="text"
              value={targetRoleInput}
              onChange={(e) => setTargetRoleInput(e.target.value)}
              className="flex-1 min-w-[220px] px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Resume & LinkedIn Tailor */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    AI Resume & LinkedIn Tailor
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleTailorResume}
                  disabled={resumeLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {resumeLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{resumeLoading ? 'Tailoring...' : 'Generate from My OS'}</span>
                </button>
              </div>

              {!resumeData ? (
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Pulls only your real completed skills, education stage, and active projects from Northstar—zero fabricated experience—and formats strong LinkedIn headlines and resume bullets for your target role.
                </p>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      LinkedIn Headline
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyResume}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{resumeCopied ? 'Copied All' : 'Copy All'}</span>
                    </button>
                  </div>
                  <p className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-medium text-slate-900 dark:text-slate-100">
                    {resumeData.linkedinHeadline}
                  </p>

                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Profile Summary
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {resumeData.professionalSummary}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Tailored Project Bullets
                    </p>
                    {resumeData.projectBullets.map((pb, idx) => (
                      <div key={idx} className="space-y-1">
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{pb.projectName}</p>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                          {pb.bullets.map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Next Identity Improvements
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {resumeData.profileImprovements.map((imp, idx) => (
                        <li key={idx}>{imp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Interactive Mock Interview Coach */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Mock Interview Coach
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartOrReplyInterview(false)}
                  disabled={interviewLoading}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  {interviewState ? 'Restart Session' : 'Start Mock Interview'}
                </button>
              </div>

              {!interviewState && !interviewLoading && (
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Practice realistic scholarship, hackathon demo, or internship interviews calibrated to <span className="font-medium text-slate-900 dark:text-slate-100">{profile.stage}</span>. Answer each question in plain words and get actionable phrasing feedback.
                </p>
              )}

              {interviewLoading && (
                <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Preparing interviewer response...</span>
                </div>
              )}

              {interviewState && !interviewLoading && (
                <div className="space-y-4">
                  {interviewState.feedback && (
                    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                      <p className="font-semibold text-slate-800 dark:text-slate-200">Interviewer Feedback</p>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        {interviewState.feedback}
                      </p>
                      {interviewState.improvedExample && (
                        <p className="pt-2 border-t border-slate-200 dark:border-slate-800 text-emerald-700 dark:text-emerald-400">
                          Stronger phrasing: “{interviewState.improvedExample}”
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      Current Question
                    </p>
                    <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {interviewState.nextQuestion}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tip: {interviewState.focusTip}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={interviewAnswer}
                      onChange={(e) => setInterviewAnswer(e.target.value)}
                      placeholder="Type your spoken response here..."
                      className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                    />
                    <button
                      type="button"
                      onClick={() => handleStartOrReplyInterview(true)}
                      disabled={!interviewAnswer.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Answer</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
