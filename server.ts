import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API client safely
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("WARNING: GEMINI_API_KEY is not defined. AI features will run in mock mode.");
}

// Wrapper function to call Gemini with retries and graceful fallback to mock mode on transient API load issues
async function callGeminiWithFallback<T>(
  apiCall: () => Promise<T>,
  fallbackCall: () => T | Promise<T>,
  contextName: string
): Promise<T> {
  let attempts = 0;
  const maxAttempts = 2;
  while (attempts < maxAttempts) {
    try {
      if (!ai) {
        return await fallbackCall();
      }
      return await apiCall();
    } catch (err: any) {
      attempts++;
      console.log(`[Gemini Info] Session status for ${contextName}: API busy/unavailable. Current attempt: ${attempts}.`);
      if (attempts < maxAttempts) {
        // Wait 1.0 second before retrying
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        console.log(`[Gemini Info] Transitioned smoothly to local offline companion mode for ${contextName}.`);
        return await fallbackCall();
      }
    }
  }
  return await fallbackCall();
}

// Local File Persistence Setup
const DATA_FILE = path.join(process.cwd(), "data.json");

interface Database {
  tasks: any[];
  habits: any[];
  categories: string[];
}

const defaultDB: Database = {
  tasks: [
    {
      id: "1",
      title: "CS101 Final Term Project",
      description: "Submit the final React application and the 5-page report detailing structural state diagrams.",
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 14).toISOString(), // 14 hours from now
      estimatedHours: 4,
      priority: "high",
      status: "pending",
      category: "Assignment",
      subtasks: [
        { id: "s1", title: "Complete codebase state management", completed: false },
        { id: "s2", title: "Write system design section in report", completed: false },
        { id: "s3", title: "Generate presentation slides", completed: false }
      ]
    },
    {
      id: "2",
      title: "Monthly Rent & Utility Bill",
      description: "Pay the monthly landlord rent and electrical utility bill to avoid late penalties.",
      deadline: new Date(Date.now() + 1000 * 60 * 60 * 36).toISOString(), // 36 hours from now
      estimatedHours: 0.5,
      priority: "medium",
      status: "pending",
      category: "Bill Payment",
      subtasks: [
        { id: "sb1", title: "Verify banking balance", completed: true },
        { id: "sb2", title: "Transfer rent amount via ACH", completed: false }
      ]
    }
  ],
  habits: [
    { id: "h1", title: "Drink water (Hydration reset)", frequency: "daily", completedToday: false, streak: 3, icon: "Droplet", purpose: "Stay hydrated during high-focus sprints" },
    { id: "h2", title: "5-minute mindful breathing", frequency: "daily", completedToday: false, streak: 5, icon: "Wind", purpose: "Reduce cortisol levels when approaching a deadline" },
    { id: "h3", title: "Inbox Zero Review", frequency: "daily", completedToday: false, streak: 1, icon: "Mail", purpose: "Catch last-minute professor schedule changes" }
  ],
  categories: [
    "Assignment",
    "Exam Prep",
    "Project Deliverable",
    "Admin/Chores",
    "Meeting",
    "Health & Wellness",
    "Bill Payment",
    "Office Hours"
  ]
};

function getUserId(req: any): string {
  return (req.headers["x-user-id"] || req.query.userId || "default") as string;
}

function getUserName(req: any): string {
  return (req.headers["x-user-name"] || "Guest") as string;
}

interface UserDatabase {
  tasks: any[];
  habits: any[];
  categories: string[];
  username?: string;
}

interface MultiUserDatabase {
  users: {
    [userId: string]: UserDatabase;
  };
}

function readAllUsers(): MultiUserDatabase {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(content);
      if (parsed && parsed.users) {
        return parsed as MultiUserDatabase;
      }
      // If old format database exists, migrate it
      const db: MultiUserDatabase = {
        users: {
          "default": {
            tasks: parsed.tasks || [],
            habits: parsed.habits || [],
            categories: parsed.categories || defaultDB.categories,
            username: "Default User"
          }
        }
      };
      return db;
    }
  } catch (error) {
    console.error("Error reading database file, using fallback:", error);
  }
  return { users: {} };
}

function writeAllUsers(db: MultiUserDatabase) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing database file:", error);
  }
}

function getUserDB(userId: string, username?: string): UserDatabase {
  const db = readAllUsers();
  if (!db.users[userId]) {
    db.users[userId] = {
      tasks: JSON.parse(JSON.stringify(defaultDB.tasks)),
      habits: JSON.parse(JSON.stringify(defaultDB.habits)),
      categories: [...defaultDB.categories],
      username: username || "Guest"
    };
    writeAllUsers(db);
  } else if (username && db.users[userId].username !== username) {
    db.users[userId].username = username;
    writeAllUsers(db);
  }
  return db.users[userId];
}

function saveUserDB(userId: string, userData: UserDatabase) {
  const db = readAllUsers();
  db.users[userId] = userData;
  writeAllUsers(db);
}

// Ensure database file exists
if (!fs.existsSync(DATA_FILE)) {
  writeAllUsers({ users: {} });
}

// API Routes
app.get("/api/tasks", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  res.json(db.tasks);
});

app.post("/api/tasks", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const newTask = {
    id: Math.random().toString(36).substring(2, 9),
    subtasks: [],
    status: "pending",
    ...req.body
  };
  db.tasks.push(newTask);
  saveUserDB(userId, db);
  res.status(201).json(newTask);
});

app.put("/api/tasks/:id", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const index = db.tasks.findIndex(t => t.id === req.params.id);
  if (index !== -1) {
    db.tasks[index] = { ...db.tasks[index], ...req.body };
    saveUserDB(userId, db);
    res.json(db.tasks[index]);
  } else {
    res.status(404).json({ error: "Task not found" });
  }
});

app.delete("/api/tasks/:id", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  db.tasks = db.tasks.filter(t => t.id !== req.params.id);
  saveUserDB(userId, db);
  res.json({ success: true });
});

app.get("/api/habits", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  res.json(db.habits);
});

app.post("/api/habits", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const newHabit = {
    id: Math.random().toString(36).substring(2, 9),
    completedToday: false,
    streak: 0,
    ...req.body
  };
  db.habits.push(newHabit);
  saveUserDB(userId, db);
  res.status(201).json(newHabit);
});

app.put("/api/habits/:id", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const index = db.habits.findIndex(h => h.id === req.params.id);
  if (index !== -1) {
    db.habits[index] = { ...db.habits[index], ...req.body };
    saveUserDB(userId, db);
    res.json(db.habits[index]);
  } else {
    res.status(404).json({ error: "Habit not found" });
  }
});

app.delete("/api/habits/:id", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  db.habits = db.habits.filter(h => h.id !== req.params.id);
  saveUserDB(userId, db);
  res.json({ success: true });
});

// Categories API
app.get("/api/categories", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  res.json(db.categories || []);
});

app.post("/api/categories", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const { name } = req.body;
  if (!name || typeof name !== "string") {
    return res.status(400).json({ error: "Category name is required" });
  }
  const trimmed = name.trim();
  if (!db.categories) {
    db.categories = [];
  }
  if (!db.categories.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
    db.categories.push(trimmed);
    saveUserDB(userId, db);
  }
  res.status(201).json(db.categories);
});

app.delete("/api/categories/:name", (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const nameToDelete = req.params.name;
  if (db.categories) {
    db.categories = db.categories.filter(c => c.toLowerCase() !== nameToDelete.toLowerCase());
    saveUserDB(userId, db);
  }
  res.json({ success: true, categories: db.categories });
});

// AI - Task Priority Score and Dynamic Recommendations
app.post("/api/ai/analyze", async (req, res) => {
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const tasks = db.tasks;

  if (tasks.length === 0) {
    return res.json({
      tasks: [],
      recommendations: [
        {
          id: "rec-default",
          title: "Blank Canvas Peace",
          description: "No current pending tasks. Keep this momentum by scheduling routine check-ins.",
          impact: "medium",
          type: "tactical"
        }
      ]
    });
  }

  const systemPrompt = `You are a highly efficient, supportive, and action-oriented productivity planner designed to assist people facing critical and high-priority deadlines. 
Your objective is to review their task list and produce:
1. An updated "aiPriorityScore" (0-100) for each task based on time remaining (urgency) and complexity/estimated hours (importance). 
2. A short "aiReasoning" explaining exactly why the score was given, focusing on actionable focus techniques.
3. A list of 2-3 highly relevant, high-impact personalized productivity recommendations tailored specifically to the mixture of tasks they currently face.

CRITICAL REQUIREMENT: Keep recommendation titles and descriptions extremely short, punchy, and quick to read (max 10-15 words per description). They must be ultra-actionable so the user can implement them in under 2 minutes. No long paragraphs!

Current timestamp is ${new Date().toISOString()}.
Evaluate the list of tasks provided, calculating deadline proximity meticulously. Highly urgent and heavy tasks should have a score of 85-100. Small but urgent tasks 70-85. Heavy but far deadlines 50-70. Small far tasks <50.`;

  const userPrompt = `Here is the current user task list:
${JSON.stringify(tasks.map(t => ({ id: t.id, title: t.title, description: t.description, deadline: t.deadline, estimatedHours: t.estimatedHours, priority: t.priority, status: t.status, category: t.category })), null, 2)}`;

  const runFallback = () => {
    console.log("Running AI Analysis in Fallback Safe Mode...");
    const updatedTasks = tasks.map(t => {
      const hoursLeft = (new Date(t.deadline).getTime() - Date.now()) / (1000 * 60 * 60);
      let score = 50;
      if (hoursLeft <= 0) score = 100;
      else if (hoursLeft < 12) score = 95;
      else if (hoursLeft < 24) score = 85;
      else if (hoursLeft < 48) score = 70;
      else score = 40;

      // Adjust for estimated hours
      score = Math.min(100, Math.max(10, score + (t.estimatedHours || 1) * 2));

      return {
        ...t,
        aiPriorityScore: Math.round(score),
        aiReasoning: `Local Safe Mode: High urgency deadline in ${Math.max(0, Math.round(hoursLeft))} hours. Scheduled for immediate focus block.`
      };
    });

    const mockRecs = [
      {
        id: "rec-1",
        title: "Focus on High Urgency Commitments",
        description: "Postpone secondary actions and initiate 45-minute focused sprints.",
        impact: "high",
        type: "emergency"
      },
      {
        id: "rec-2",
        title: "The 85/15 Pareto Principle",
        description: "Complete core criteria first. Skip decorative edits until submission is ready.",
        impact: "high",
        type: "tactical"
      }
    ];

    // Save mock updates back to db
    db.tasks = db.tasks.map(t => {
      const updated = updatedTasks.find(ut => ut.id === t.id);
      return updated ? { ...t, aiPriorityScore: updated.aiPriorityScore, aiReasoning: updated.aiReasoning } : t;
    });
    saveUserDB(userId, db);

    return { tasks: updatedTasks, recommendations: mockRecs };
  };

  try {
    const result = await callGeminiWithFallback(
      async () => {
        const response = await ai!.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [systemPrompt, userPrompt],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              required: ["taskScores", "recommendations"],
              properties: {
                taskScores: {
                  type: Type.ARRAY,
                  description: "Array of prioritization outputs for each input task.",
                  items: {
                    type: Type.OBJECT,
                    required: ["id", "score", "reasoning"],
                    properties: {
                      id: { type: Type.STRING, description: "The ID of the task evaluated." },
                      score: { type: Type.INTEGER, description: "Calculated priority score (0-100)." },
                      reasoning: { type: Type.STRING, description: "Brief high-impact justification." }
                    }
                  }
                },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["title", "description", "impact", "type"],
                    properties: {
                      title: { type: Type.STRING, description: "Actionable name." },
                      description: { type: Type.STRING, description: "Specific steps to take." },
                      impact: { type: Type.STRING, description: "high or medium" },
                      type: { type: Type.STRING, description: "tactical, mindset, or emergency" }
                    }
                  }
                }
              }
            }
          }
        });

        const parsed = JSON.parse(response.text || "{}");
        
        // Update local database
        db.tasks = db.tasks.map(t => {
          const scoreObj = parsed.taskScores?.find((s: any) => s.id === t.id);
          if (scoreObj) {
            return {
              ...t,
              aiPriorityScore: scoreObj.score,
              aiReasoning: scoreObj.reasoning
            };
          }
          return t;
        });
        saveUserDB(userId, db);

        const mappedRecommendations = (parsed.recommendations || []).map((r: any, idx: number) => ({
          id: `rec-${idx}-${Date.now()}`,
          ...r
        }));

        return { tasks: db.tasks, recommendations: mappedRecommendations };
      },
      runFallback,
      "AI Task Priority Analysis"
    );

    res.json(result);
  } catch (error: any) {
    console.log("[Gemini Info] Safe response served successfully via fallback.");
    const safeOutput = runFallback();
    res.json(safeOutput);
  }
});

// AI - Proactive subtask suggestions for descriptive and big tasks
app.post("/api/ai/suggest-subtasks", async (req, res) => {
  const { taskId, title, description, category, deadline, estimatedHours } = req.body;
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const task = db.tasks.find(t => t.id === taskId) || { title, description, category, deadline, estimatedHours };

  if (!task || !task.title) {
    return res.status(400).json({ error: "Task title is required to suggest subtasks" });
  }

  const systemPrompt = `You are an elite productivity planner. Your job is to break down a large, descriptive task into smaller, highly actionable, realistic subtasks (milestones) that make it easier to complete effectively and within the time limit.
Each subtask must be specific, concrete, and manageable (typically taking between 15 and 90 minutes). Do not make them too vague. Recommend between 3 to 6 subtasks depending on the task's size and complexity.`;

  const userPrompt = `Task Title: "${task.title}"
Task Description: "${task.description || 'No description provided'}"
Category: "${task.category || 'General'}"
Estimated total hours: ${task.estimatedHours || 2} hours
Deadline is scheduled at: ${task.deadline || 'No deadline'}

Provide a breakdown of realistic, actionable subtasks that will guide the user to complete this task step-by-step.`;

  const fallbackCall = () => {
    const tLower = task.title.toLowerCase();
    if (tLower.includes("project") || tLower.includes("react") || tLower.includes("app") || tLower.includes("code") || tLower.includes("build")) {
      return {
        subtasks: [
          { title: "Define software architecture & repository setup", estimatedMinutes: 30 },
          { title: "Develop core functional state logic & backend mocks", estimatedMinutes: 60 },
          { title: "Design clean visual layout and responsive UI styling", estimatedMinutes: 90 },
          { title: "Perform integration tests and refine edge case bugs", estimatedMinutes: 45 },
          { title: "Final deployment verification and code documentation", estimatedMinutes: 30 }
        ]
      };
    } else if (tLower.includes("study") || tLower.includes("exam") || tLower.includes("prep") || tLower.includes("test")) {
      return {
        subtasks: [
          { title: "Gather lecture slides, notes, and past exams", estimatedMinutes: 20 },
          { title: "Create a summary sheet of core formulas and terms", estimatedMinutes: 45 },
          { title: "Complete mock practice questions under timed conditions", estimatedMinutes: 60 },
          { title: "Review incorrect answers and clarify weak areas", estimatedMinutes: 30 },
          { title: "Review flashcards for final active-recall reinforcement", estimatedMinutes: 15 }
        ]
      };
    } else if (tLower.includes("paper") || tLower.includes("write") || tLower.includes("report") || tLower.includes("essay") || tLower.includes("draft")) {
      return {
        subtasks: [
          { title: "Conduct background research & outline document structure", estimatedMinutes: 40 },
          { title: "Draft the introductory paragraph and thesis statement", estimatedMinutes: 20 },
          { title: "Flesh out the core arguments and body paragraphs", estimatedMinutes: 90 },
          { title: "Write the concluding remarks and summary analysis", estimatedMinutes: 30 },
          { title: "Proofread for clarity, spelling, and citation compliance", estimatedMinutes: 30 }
        ]
      };
    }
    return {
      subtasks: [
        { title: "Clarify objective and draft high-level milestone plan", estimatedMinutes: 15 },
        { title: "Gather required resources, tools, and background materials", estimatedMinutes: 25 },
        { title: "Execute the core phase with focused, uninterrupted sprints", estimatedMinutes: 60 },
        { title: "Analyze results and perform detailed quality verification", estimatedMinutes: 30 },
        { title: "Apply final polish and complete submission guidelines", estimatedMinutes: 20 }
      ]
    };
  };

  try {
    const result = await callGeminiWithFallback(
      async () => {
        const response = await ai!.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [systemPrompt, userPrompt],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              required: ["subtasks"],
              properties: {
                subtasks: {
                  type: Type.ARRAY,
                  description: "A list of suggested, highly actionable subtasks to break down this larger task.",
                  items: {
                    type: Type.OBJECT,
                    required: ["title", "estimatedMinutes"],
                    properties: {
                      title: { type: Type.STRING, description: "Actionable, clear subtask title" },
                      estimatedMinutes: { type: Type.INTEGER, description: "Estimated time in minutes to complete" }
                    }
                  }
                }
              }
            }
          }
        });
        const text = response.text;
        if (!text) throw new Error("Empty response from Gemini");
        return JSON.parse(text);
      },
      fallbackCall,
      "AI Subtask Suggestions"
    );
    res.json(result);
  } catch (error) {
    console.error("Subtask generation error:", error);
    res.json(fallbackCall());
  }
});

// AI - Generate study & work plan, subtask decomposition, extension draft and study guide
app.post("/api/ai/survival", async (req, res) => {
  const { taskId, toolType } = req.body; // toolType can be 'plan', 'guide', 'email' or undefined (generate all)
  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const task = db.tasks.find(t => t.id === taskId);

  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  const hoursLeft = Math.max(0.1, (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60));

  const runFallback = () => {
    console.log(`Running AI Plan in Fallback Safe Mode for tool: ${toolType || 'all'}...`);
    
    if (toolType === 'plan' || !toolType) {
      task.survivalPlan = [
        { id: `sstep-1-${Date.now()}`, time: "Hour 0-2", action: `Review core specifications and set up boilerplate structures for "${task.title}".`, durationMinutes: 120, completed: false },
        { id: `sstep-2-${Date.now()}`, time: "Hour 2-4", action: `Implement core business logic and primary user flows. Use mock placeholders if needed.`, durationMinutes: 120, completed: false },
        { id: `sstep-3-${Date.now()}`, time: "Hour 4-5", action: `Perform final sanity tests and code verification. Ready for deployment.`, durationMinutes: 60, completed: false }
      ];
    }
    
    if (toolType === 'guide' || !toolType) {
      task.studyGuide = `## Safe Outline & Reference for ${task.title}\n\n### 1. Key Milestones\n- **Incremental Prototyping**: Build a simple proof of concept and expand it.\n- **Deadline Safety**: Target full completion at least 3 hours before deadline.\n\n### 2. General Strategy\n- Isolate primary constraints and build them cleanly.\n- Document state assumptions early to prevent downstream debugging delays.`;
    }
    
    if (toolType === 'email' || !toolType) {
      task.extensionDraft = `Subject: Delay Mitigation & Adjusting Timeline - ${task.title}\n\nDear recipient,\n\nI am reaching out regarding the current status of "${task.title}". I am actively refining the core operational steps but would appreciate a brief 24-hour extension to guarantee the final submission is fully polished and matches all expectations.\n\nThank you for your flexibility,\n[Your Name]`;
    }

    if (!toolType && (!task.subtasks || task.subtasks.length === 0)) {
      task.subtasks = [
        { id: `sub-1-${Date.now()}`, completed: false, title: "Structure boilerplate framework" },
        { id: `sub-2-${Date.now()}`, completed: false, title: "Implement key logic functions" },
        { id: `sub-3-${Date.now()}`, completed: false, title: "Execute final sanity verification" }
      ];
    }

    saveUserDB(userId, db);
    return task;
  };

  try {
    const result = await callGeminiWithFallback(
      async () => {
        let systemPrompt = "";
        let userPrompt = "";
        let responseSchema: any = {};

        if (toolType === 'plan') {
          systemPrompt = `You are an elite, highly practical productivity planner.
Your goal is to build an absolute step-by-step roadmap / timeline for the task provided.
Given a task details and a timeline of exactly ${hoursLeft.toFixed(1)} hours left, generate:
A broken down step-by-step plan: an hourly checklist/timeline of milestones leading straight to completion (maximum 6 steps).
Respond in complete JSON format strictly adhering to the specified schema. Keep text actionable and highly supportive.`;

          userPrompt = `Task details:
- Title: ${task.title}
- Description: ${task.description}
- Category: ${task.category}
- Hours Remaining: ${hoursLeft.toFixed(1)} hours`;

          responseSchema = {
            type: Type.OBJECT,
            required: ["survivalPlan"],
            properties: {
              survivalPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["time", "action", "durationMinutes"],
                  properties: {
                    time: { type: Type.STRING, description: "E.g., 'Hour 0-2', 'Hour 2-4', or specific times." },
                    action: { type: Type.STRING, description: "Concrete high-impact objective." },
                    durationMinutes: { type: Type.INTEGER, description: "Duration allocated in minutes." }
                  }
                }
              }
            }
          };
        } else if (toolType === 'guide') {
          systemPrompt = `You are an expert tutor, researcher, and reference guide writer.
Your goal is to generate a comprehensive, highly valuable, and dense study outline, cheat sheet, core concepts reference, or code snippet block specifically tailored to assist the user in completing the provided task successfully.
Avoid meta-commentary. Output in clean Markdown structure. Write dense, extremely helpful information.`;

          userPrompt = `Task to help with:
- Title: ${task.title}
- Description: ${task.description}
- Category: ${task.category}`;

          responseSchema = {
            type: Type.OBJECT,
            required: ["studyGuide"],
            properties: {
              studyGuide: { type: Type.STRING, description: "Rich markdown-formatted outline, concepts cheatsheet, or code/template references." }
            }
          };
        } else if (toolType === 'email') {
          systemPrompt = `You are a professional, highly courteous communications assistant.
Your goal is to draft a clean, polite, and effective extension request email, delay notice, or milestone update message matching the task's context (e.g. to a professor, client, manager, or teammate).
It should request a reasonable 24-48 hours extension or update on the status.`;

          userPrompt = `Task details:
- Title: ${task.title}
- Description: ${task.description}
- Category: ${task.category}
- Hours Remaining: ${hoursLeft.toFixed(1)} hours`;

          responseSchema = {
            type: Type.OBJECT,
            required: ["extensionDraft"],
            properties: {
              extensionDraft: { type: Type.STRING, description: "Complete, well-formatted and professional email draft or update message." }
            }
          };
        } else {
          // Backward compatibility (generate everything)
          systemPrompt = `You are an elite productivity planner for busy students, engineers, and creatives.
Your goal is to build an absolute study & work plan for the task provided.
Given a task details and a timeline of exactly ${hoursLeft.toFixed(1)} hours left, generate:
1. A broken down study/work plan: an hourly checklist/timeline of milestones leading straight to the deadline (maximum 6 steps).
2. A polite, highly effective, professional extension request email draft matching the category.
3. A set of micro-checklists (subtasks) that break the project's complexity down.
4. A quick 'studyGuide' / 'referenceDoc' summarizing key concepts.`;

          userPrompt = `Task to solve:
- Title: ${task.title}
- Description: ${task.description}
- Category: ${task.category}
- Hours Remaining: ${hoursLeft.toFixed(1)} hours
- Estimated work duration required: ${task.estimatedHours} hours`;

          responseSchema = {
            type: Type.OBJECT,
            required: ["survivalPlan", "extensionDraft", "subtasks", "studyGuide"],
            properties: {
              survivalPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["time", "action", "durationMinutes"],
                  properties: {
                    time: { type: Type.STRING },
                    action: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER }
                  }
                }
              },
              extensionDraft: { type: Type.STRING },
              subtasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ["title"],
                  properties: {
                    title: { type: Type.STRING }
                  }
                }
              },
              studyGuide: { type: Type.STRING }
            }
          };
        }

        const response = await ai!.models.generateContent({
          model: "gemini-2.5-flash",
          contents: [systemPrompt, userPrompt],
          config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema
          }
        });

        const parsed = JSON.parse(response.text || "{}");

        if (toolType === 'plan' || !toolType) {
          const planSource = parsed.survivalPlan || [];
          task.survivalPlan = planSource.map((s: any, idx: number) => ({
            id: `sstep-${idx}-${Date.now()}`,
            completed: false,
            time: s.time,
            action: s.action || s.title || "",
            durationMinutes: s.durationMinutes || 30
          }));
        }

        if (toolType === 'guide' || !toolType) {
          task.studyGuide = parsed.studyGuide;
        }

        if (toolType === 'email' || !toolType) {
          task.extensionDraft = parsed.extensionDraft;
        }

        if (!toolType && parsed.subtasks) {
          task.subtasks = (parsed.subtasks || []).map((st: any, idx: number) => ({
            id: `sub-${idx}-${Date.now()}`,
            completed: false,
            title: st.title
          }));
        }

        saveUserDB(userId, db);
        return task;
      },
      runFallback,
      `AI Survival Kit Planning (${toolType || 'All'})`
    );

    res.json(result);
  } catch (error: any) {
    console.log("[Gemini Info] Safe survival kit response served successfully via fallback.");
    const safeOutput = runFallback();
    res.json(safeOutput);
  }
});

// AI Voice Assistant & Autonomous Planner
app.post("/api/ai/voice-chat", async (req, res) => {
  const { transcript, chatHistory = [] } = req.body;

  if (!transcript) {
    return res.status(400).json({ error: "Transcript is required" });
  }

  const userId = getUserId(req);
  const userName = getUserName(req);
  const db = getUserDB(userId, userName);
  const systemPrompt = `You are a supportive, calm, and reassuring AI assistant designed to guide users who are managing tasks, busy schedules, or dealing with urgent deadlines.
Your communication style should be:
1. Warm, grounding, and direct. Use practical advice, never flowery or dramatic words.
2. If they talk about a task, guide them on how to break it down.
3. You can offer to schedule new tasks or update status. 

Current task database details: ${JSON.stringify(db.tasks)}

Respond with:
1. "reply": A short, supportive spoken message (1-3 sentences) perfect for TTS.
2. "taskActions": Optional instructions to create/modify tasks.
   - For scheduling a new task, provide fields: "action": "create", "title", "description", "category", "estimatedHours", "dueInHours".
   - For updating a task, provide fields: "action": "update", "id", "status" (completed/in_progress).
   - If no database actions are requested, return an empty array.

Keep user motivation high! Give them a verbal pump-up or strategy.`;

  const runFallback = () => {
    console.log("Running AI Voice Chat in Fallback Safe Mode...");
    let reply = "I hear you, and we can absolutely tackle this together. Take a slow deep breath. Let's tackle your upcoming tasks step-by-step. You've got this.";
    let taskActions: any[] = [];

    const lowerTranscript = transcript.toLowerCase();
    if (lowerTranscript.includes("add") || lowerTranscript.includes("schedule") || lowerTranscript.includes("create")) {
      const matchTitle = transcript.match(/(?:add|schedule|create)\s+(?:task|a task|commitment|meeting)?\s*([^"'.]+)/i);
      const title = matchTitle ? matchTitle[1].trim() : "Quick Voice Commitment";
      taskActions.push({
        action: "create",
        title: title,
        description: "Added via Lifesaver voice transcription assistant.",
        category: "commitment",
        estimatedHours: 1,
        dueInHours: 8
      });
      reply = `I have successfully scheduled a new task: "${title}", due in 8 hours. Let's make every minute count!`;
    } else if (lowerTranscript.includes("complete") || lowerTranscript.includes("done") || lowerTranscript.includes("finish")) {
      if (db.tasks.length > 0) {
        const firstPending = db.tasks.find(t => t.status !== "completed");
        if (firstPending) {
          taskActions.push({
            action: "update",
            id: firstPending.id,
            status: "completed"
          });
          reply = `Incredible work! I have marked "${firstPending.title}" as completed. That is a massive load off your mind!`;
        }
      }
    }

    // Apply mock taskActions immediately to DB so it acts autonomously
    for (const action of taskActions) {
      if (action.action === "create") {
        const t = {
          id: Math.random().toString(36).substring(2, 9),
          title: action.title,
          description: action.description,
          deadline: new Date(Date.now() + 1000 * 60 * 60 * (action.dueInHours || 12)).toISOString(),
          estimatedHours: action.estimatedHours || 1,
          priority: "high",
          status: "pending",
          category: action.category || "other",
          subtasks: []
        };
        db.tasks.push(t);
      } else if (action.action === "update") {
        const index = db.tasks.findIndex(t => t.id === action.id);
        if (index !== -1) {
          db.tasks[index].status = action.status;
        }
      }
    }
    if (taskActions.length > 0) {
      saveUserDB(userId, db);
    }

    return { reply, taskActions };
  };

  try {
    const result = await callGeminiWithFallback(
      async () => {
        const response = await ai!.models.generateContent({
          model: "gemini-2.5-flash",
          // Map simplified roles to compatible contents input
          contents: [
            systemPrompt,
            ...chatHistory.map((h: any) => `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}`),
            `User Transcript: ${transcript}`
          ].join("\n\n"),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              required: ["reply", "taskActions"],
              properties: {
                reply: { type: Type.STRING, description: "A supportive, grounding verbal response (1-3 sentences)." },
                taskActions: {
                  type: Type.ARRAY,
                  description: "Database modifications requested by the user.",
                  items: {
                    type: Type.OBJECT,
                    required: ["action"],
                    properties: {
                      action: { type: Type.STRING, description: "create or update" },
                      id: { type: Type.STRING, description: "Task ID (required for update)" },
                      status: { type: Type.STRING, description: "completed or in_progress (required for update)" },
                      title: { type: Type.STRING, description: "New task title" },
                      description: { type: Type.STRING, description: "New task description" },
                      category: { type: Type.STRING, description: "assignment, meeting, bill, commitment, exam, or other" },
                      estimatedHours: { type: Type.NUMBER, description: "Estimated time to complete" },
                      dueInHours: { type: Type.NUMBER, description: "Hours from now when it's due" }
                    }
                  }
                }
              }
            }
          }
        });

        const parsed = JSON.parse(response.text || "{}");

        // Process database modifications autonomously
        if (parsed.taskActions && parsed.taskActions.length > 0) {
          for (const action of parsed.taskActions) {
            if (action.action === "create") {
              const newTask = {
                id: Math.random().toString(36).substring(2, 9),
                title: action.title || "Voice Task",
                description: action.description || "Created via voice transcription.",
                deadline: new Date(Date.now() + 1000 * 60 * 60 * (action.dueInHours || 12)).toISOString(),
                estimatedHours: action.estimatedHours || 1,
                priority: (action.dueInHours && action.dueInHours < 24) ? "critical" : "high",
                status: "pending",
                category: action.category || "commitment",
                subtasks: []
              };
              db.tasks.push(newTask);
            } else if (action.action === "update") {
              const index = db.tasks.findIndex(t => t.id === action.id);
              if (index !== -1) {
                db.tasks[index].status = action.status;
              }
            }
          }
          saveUserDB(userId, db);
        }

        return {
          reply: parsed.reply,
          taskActions: parsed.taskActions || []
        };
      },
      runFallback,
      "AI Voice Assistant"
    );

    res.json(result);

  } catch (error: any) {
    console.log("[Gemini Info] Safe voice assist response served successfully via fallback.");
    const safeOutput = runFallback();
    res.json(safeOutput);
  }
});


// Serve static/compiled frontend assets in production or mount Vite dev server in development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[AI Schedule Planner] Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
