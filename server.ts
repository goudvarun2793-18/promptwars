import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleGeminiError(err: unknown, res: express.Response) {
  const message = err instanceof Error ? err.message : 'Unexpected AI service error';
  const lower = message.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('not configured')) {
    return res.status(403).json({
      error: 'Gemini API key is missing or invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return res.status(429).json({
      error: 'AI request quota reached. Please wait a moment and try again.',
    });
  }
  return res.status(500).json({ error: message });
}

function sanitizeText(val: unknown, maxLen = 2000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems = 20, maxLen = 160): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Career & Stream Discovery Assessment
  app.post('/api/career/discover', async (req, res) => {
    try {
      const stage = sanitizeText(req.body?.stage, 120);
      const subjects = sanitizeStringArray(req.body?.subjects, 12, 80);
      const interests = sanitizeStringArray(req.body?.interests, 12, 80);
      const workStyle = sanitizeText(req.body?.workStyle, 200);
      const reflection = sanitizeText(req.body?.reflection, 1200);

      if (!stage) {
        return res.status(400).json({ error: 'Current education stage is required.' });
      }

      const ai = getAiClient();
      const prompt = `
Student Profile:
- Education Stage: ${stage}
- Favorite / Comfortable Subjects: ${subjects.join(', ') || 'Not specified'}
- Activities & Interests: ${interests.join(', ') || 'Not specified'}
- Preferred Work Style: ${workStyle || 'Balanced'}
- Student's Own Words / Confusion: "${reflection || 'I am unsure where to start or what to study next.'}"

Task:
Act as an empathetic, practical Indian & global career mentor. Recommend 3 distinct, personalized career paths suited to this exact student's stage and inclinations.
If they are in Class 10 or Class 11-12, give concrete stream recommendations (e.g., Science PCM + CS, Commerce with Applied Math, Design/Humanities + Digital Media, Bio-Sciences) and entrance/degree pathways.
If they are in college or graduating, give concrete specialization tracks, target roles, and skill bridges.
Be specific and encouraging, never generic.
`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mentorSummary: { type: Type.STRING, description: '2-3 sentence empathetic synthesis of the student profile.' },
              paths: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    streamOrDegree: { type: Type.STRING, description: 'Exact Class 11-12 stream, college degree, or specialization.' },
                    matchReason: { type: Type.STRING },
                    dayInLife: { type: Type.STRING },
                    emergingOutlook: { type: Type.STRING },
                    coreSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                    starterMilestones: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          phase: { type: Type.STRING },
                          title: { type: Type.STRING },
                          timeframe: { type: Type.STRING },
                          detail: { type: Type.STRING },
                        },
                        required: ['phase', 'title', 'timeframe', 'detail'],
                      },
                    },
                    alternativePivots: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: [
                    'id',
                    'title',
                    'streamOrDegree',
                    'matchReason',
                    'dayInLife',
                    'emergingOutlook',
                    'coreSkills',
                    'starterMilestones',
                    'alternativePivots',
                  ],
                },
              },
            },
            required: ['mentorSummary', 'paths'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 2. Full Stage-Adapted Roadmap & Skill Gap Generator
  app.post('/api/career/roadmap-generate', async (req, res) => {
    try {
      const goal = sanitizeText(req.body?.goal, 200);
      const stage = sanitizeText(req.body?.stage, 120);
      const currentSkills = sanitizeStringArray(req.body?.currentSkills, 20, 80);

      if (!goal || !stage) {
        return res.status(400).json({ error: 'Career goal and education stage are required.' });
      }

      const ai = getAiClient();
      const prompt = `
Create a personalized, actionable career roadmap and skill-gap plan for:
- Target Career Goal: ${goal}
- Current Education Stage: ${stage}
- Existing Skills: ${currentSkills.join(', ') || 'Beginner / Starting from scratch'}

Requirements:
1. Build 6 sequential milestones spanning: Foundation, Core Skills, Build & Showcase, Opportunities & Hackathons, Professional Identity, and Internship/Job Launch. Tailor them strictly to "${stage}" (if Class 10, start with stream/foundation choices & beginner builds before college internships).
2. Identify 5 core skills with realistic target proficiency (1-100), current estimated proficiency based on existing skills, and 1 concrete free learning resource each (e.g., CS50, NPTEL, Khan Academy, freeCodeCamp, Kaggle, Google Digital Garage).
3. Include 2 alternative career pathways they could pivot to from this track.
4. Provide 4 immediate weekly action tasks (each 20-45 minutes) to start this week.
`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              streamOrDegree: { type: Type.STRING },
              alternativePaths: { type: Type.ARRAY, items: { type: Type.STRING } },
              milestones: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phase: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    timeframe: { type: Type.STRING },
                    deliverable: { type: Type.STRING },
                  },
                  required: ['phase', 'title', 'description', 'timeframe', 'deliverable'],
                },
              },
              skills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                    currentLevel: { type: Type.INTEGER },
                    targetLevel: { type: Type.INTEGER },
                    resourceTitle: { type: Type.STRING },
                    resourceType: { type: Type.STRING },
                    dailyFocus: { type: Type.STRING },
                  },
                  required: ['name', 'category', 'currentLevel', 'targetLevel', 'resourceTitle', 'resourceType', 'dailyFocus'],
                },
              },
              weeklyTasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    duration: { type: Type.STRING },
                  },
                  required: ['title', 'category', 'duration'],
                },
              },
            },
            required: ['streamOrDegree', 'alternativePaths', 'milestones', 'skills', 'weeklyTasks'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 3. Skill Micro-Challenge & Daily Plan Breakdown
  app.post('/api/career/skill-challenge', async (req, res) => {
    try {
      const skillName = sanitizeText(req.body?.skillName, 120);
      const stage = sanitizeText(req.body?.stage, 120);
      const goal = sanitizeText(req.body?.goal, 200);

      if (!skillName) {
        return res.status(400).json({ error: 'Skill name is required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Generate a focused 3-question diagnostic quiz and a 30-minute practical mini-assignment for the skill "${skillName}" tailored to a "${stage}" student aiming for "${goal}".`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              todayPlan: { type: Type.STRING, description: 'Concrete 30-minute study plan for today.' },
              miniAssignment: { type: Type.STRING, description: 'One practical hands-on exercise they can do right now.' },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['todayPlan', 'miniAssignment', 'questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 4. AI Project Blueprint & README Generator
  app.post('/api/career/project-blueprint', async (req, res) => {
    try {
      const stage = sanitizeText(req.body?.stage, 120);
      const goal = sanitizeText(req.body?.goal, 200);
      const skills = sanitizeStringArray(req.body?.skills, 15, 80);
      const theme = sanitizeText(req.body?.theme, 250);

      if (!goal) {
        return res.status(400).json({ error: 'Career goal is required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Design a portfolio-worthy hands-on project for a ${stage} student aiming for ${goal}.
Current skills: ${skills.join(', ') || 'Beginner'}.
Optional focus/theme: ${theme || 'Real-world student impact'}.
Provide a clear scope, realistic tech stack for their stage, 5 concrete build steps, an open-source extension idea, and a crisp GitHub README summary.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              difficulty: { type: Type.STRING },
              estimatedHours: { type: Type.STRING },
              problemSolved: { type: Type.STRING },
              techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
              buildSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              openSourceIdea: { type: Type.STRING },
              readmeDraft: { type: Type.STRING },
            },
            required: ['title', 'difficulty', 'estimatedHours', 'problemSolved', 'techStack', 'buildSteps', 'openSourceIdea', 'readmeDraft'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 5. Opportunity Eligibility & Winning Strategy Analyzer
  app.post('/api/career/opportunity-fit', async (req, res) => {
    try {
      const studentSummary = sanitizeText(req.body?.studentSummary, 1500);
      const opportunityTitle = sanitizeText(req.body?.opportunityTitle, 200);
      const opportunityDetails = sanitizeText(req.body?.opportunityDetails, 1200);

      if (!opportunityTitle) {
        return res.status(400).json({ error: 'Opportunity title is required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Evaluate this student's fit and preparation plan for the opportunity below.
Student Snapshot: ${studentSummary}
Opportunity: ${opportunityTitle}
Details: ${opportunityDetails}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              readinessVerdict: { type: Type.STRING, description: 'Clear verdict like Ready to Apply, Stretch Target, or Build Foundation First' },
              whyItMatters: { type: Type.STRING },
              gapsToClose: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
              tailoredPitch: { type: Type.STRING, description: 'Short 3-sentence application pitch or motivation paragraph tailored to the student.' },
            },
            required: ['readinessVerdict', 'whyItMatters', 'gapsToClose', 'actionChecklist', 'tailoredPitch'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 6. Resume, LinkedIn & Portfolio Tailor
  app.post('/api/career/resume-tailor', async (req, res) => {
    try {
      const targetRole = sanitizeText(req.body?.targetRole, 200);
      const studentContext = sanitizeText(req.body?.studentContext, 2500);

      if (!targetRole) {
        return res.status(400).json({ error: 'Target role or opportunity is required.' });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Using ONLY the student's real completed skills, education stage, and shipped/active projects below (do not invent fake jobs or fake degrees), tailor their professional identity for: "${targetRole}".
Student Data: ${studentContext}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              linkedinHeadline: { type: Type.STRING },
              professionalSummary: { type: Type.STRING },
              projectBullets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    projectName: { type: Type.STRING },
                    bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['projectName', 'bullets'],
                },
              },
              profileImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['linkedinHeadline', 'professionalSummary', 'projectBullets', 'profileImprovements'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 7. Interactive Mock Interview Coach
  app.post('/api/career/mock-interview', async (req, res) => {
    try {
      const targetRole = sanitizeText(req.body?.targetRole, 200);
      const stage = sanitizeText(req.body?.stage, 120);
      const currentQuestion = sanitizeText(req.body?.currentQuestion, 500);
      const userAnswer = sanitizeText(req.body?.userAnswer, 2000);

      if (!targetRole) {
        return res.status(400).json({ error: 'Target role is required.' });
      }

      const ai = getAiClient();
      const prompt = userAnswer
        ? `Student Stage: ${stage}. Target Role/Program: ${targetRole}.
Previous Question: "${currentQuestion}"
Student's Answer: "${userAnswer}"
Give constructive, warm, actionable feedback on their answer, offer a stronger sample phrasing, and ask the next realistic interview question.`
        : `Student Stage: ${stage}. Target Role/Program: ${targetRole}.
Start a realistic mock interview appropriate for their level (college admission/scholarship interview for Class 10-12, or hackathon/internship technical-behavioral interview for college). Ask the first clear question.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              feedback: { type: Type.STRING, description: 'Constructive feedback on the previous answer, or welcome note on turn 1.' },
              improvedExample: { type: Type.STRING, description: 'Stronger example answer if userAnswer was provided, otherwise empty string.' },
              nextQuestion: { type: Type.STRING },
              focusTip: { type: Type.STRING },
            },
            required: ['feedback', 'improvedExample', 'nextQuestion', 'focusTip'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  // 8. Personal AI Career Agent (Context-Aware + Action Proposals)
  app.post('/api/career/agent', async (req, res) => {
    try {
      const message = sanitizeText(req.body?.message, 2000);
      const osSnapshot = sanitizeText(req.body?.osSnapshot, 4000);
      const history = Array.isArray(req.body?.history)
        ? req.body.history
            .slice(-8)
            .map((m: { role?: unknown; text?: unknown }) => ({
              role: m?.role === 'assistant' ? 'assistant' : 'user',
              text: sanitizeText(m?.text, 1000),
            }))
            .filter((m: { text: string }) => m.text.length > 0)
        : [];

      if (!message) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }

      const ai = getAiClient();
      const historyText = history
        .map((m: { role: string; text: string }) => `${m.role === 'assistant' ? 'Agent' : 'Student'}: ${m.text}`)
        .join('\n');

      const prompt = `
You are Northstar, the student's personal AI Career Agent inside their Career OS.
You have full visibility into their live Career OS state below. NEVER give generic textbook lists when you can reference their actual stage, career goal, completed milestones, skill gaps, projects, and upcoming deadlines!
Keep the student in control: if a concrete update to their Career OS would help (adding a weekly task, adding a roadmap milestone, or creating a project starter), propose up to 2 crisp actions in "proposedActions" so they can click "Approve & Add" if they choose.

LIVE STUDENT CAREER OS SNAPSHOT:
${osSnapshot}

RECENT CONVERSATION:
${historyText || 'None yet'}

CURRENT STUDENT MESSAGE:
${message}
`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING, description: 'Clear, personal, actionable guidance referencing the student OS state. Plain prose or clean short paragraphs.' },
              followUpPrompts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '2-3 smart next questions the student might ask.',
              },
              proposedActions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING, description: 'One of: add_weekly_task, add_milestone, add_project' },
                    label: { type: Type.STRING, description: 'Short button label like "Add weekly task: Build Weather CLI"' },
                    title: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    meta: { type: Type.STRING, description: 'Duration, timeframe, or tech stack comma list' },
                  },
                  required: ['type', 'label', 'title', 'detail', 'meta'],
                },
              },
            },
            required: ['reply', 'followUpPrompts', 'proposedActions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      handleGeminiError(err, res);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Northstar Career OS server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
