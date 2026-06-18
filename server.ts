import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini with the modern SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper for error handling including 429 Quota and 503 Unavailable issues
function handleAIError(error: any, res: express.Response) {
  console.error("Gemini AI Error:", error);
  
  const errorMessage = error.message || "";
  const status = error.status || 0;

  // Checking for common quota error indicators
  const isQuotaError = 
    status === 429 || 
    errorMessage.includes("429") || 
    errorMessage.includes("quota") ||
    errorMessage.includes("Too Many Requests") ||
    errorMessage.includes("RESOURCE_EXHAUSTED");

  const isUnavailable = 
    status === 503 || 
    errorMessage.includes("503") || 
    errorMessage.includes("high demand") || 
    errorMessage.includes("UNAVAILABLE") ||
    errorMessage.includes("service unavailable");

  if (isQuotaError) {
    return res.status(429).json({ 
      error: "Quota Exceeded", 
      message: "The AI service is currently at capacity or your daily quota is reached. Please try again later." 
    });
  }

  if (isUnavailable) {
    return res.status(503).json({
      error: "High Demand",
      message: "The AI system is busy or temporarily unavailable. Please try again in 30 seconds."
    });
  }

  res.status(500).json({ 
    error: "AI Generation Error", 
    message: "Failed to generate content. Please try again." 
  });
}

// Use gemini-3.1-flash-lite for higher quota and fast basic tasks
const DEFAULT_MODEL = "gemini-3.1-flash-lite";
const PRO_MODEL = "gemini-3.1-pro-preview";

// API Endpoints
app.post("/api/ai/topic-search", async (req, res) => {
  const { topic } = req.body;
  if (!topic) return res.status(400).json({ error: "Missing topic" });
  try {
    const result = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: `Analysis for topic: "${topic.substring(0, 100)}". Short definition, 3 core concepts, steps, 2 examples, pros/cons, 5 interview Q&A.` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: { type: Type.STRING },
            importantPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            shortNotes: { type: Type.STRING },
            detailedNotes: { type: Type.STRING },
            summary: { type: Type.STRING },
            examples: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyFormulas: { type: Type.ARRAY, items: { type: Type.STRING } },
            interviewQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  q: { type: Type.STRING },
                  a: { type: Type.STRING }
                },
                required: ["q", "a"]
              }
            },
            previousYearQuestions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["explanation", "importantPoints", "summary"]
        }
      }
    });

    const rawText = result.text || "";
    if (!rawText) {
      throw new Error("Empty response from AI engine");
    }

    try {
      const parsedData = JSON.parse(rawText);
      res.json(parsedData);
    } catch (parseError) {
      console.error("JSON Parse Error. Raw Output:", rawText);
      // Failsafe fallback object
      res.json({
        explanation: "We encountered an issue parsing the AI's logic block. The core concepts for " + topic + " include fundamentals specific to this subject.",
        importantPoints: ["AI generation succeeded but formatting failed", "Please try scanning again for a cleaner result"],
        summary: "Incomplete generation due to formatting constraints.",
        shortNotes: "Topic: " + topic,
        detailedNotes: "Please retry the scan to get full expert notes.",
        examples: [],
        keyFormulas: [],
        interviewQuestions: [],
        previousYearQuestions: []
      });
    }
  } catch (error) {
    handleAIError(error, res);
  }
});

app.post("/api/ai/generate-quiz", async (req, res) => {
  const { topic, difficulty = "Medium", count = 5 } = req.body;
  if (!topic) return res.status(400).json({ error: "Missing topic" });
  try {
    const result = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: `Gen ${count} MCQs for "${topic}" (${difficulty}).` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctAnswer"]
              }
            }
          },
          required: ["questions"]
        }
      }
    });

    res.json(JSON.parse(result.text || "{\"questions\":[]}"));
  } catch (error) {
    handleAIError(error, res);
  }
});

app.post("/api/ai/generate-flashcards", async (req, res) => {
  const { topic } = req.body;
  if (!topic) return res.status(400).json({ error: "Missing topic" });
  try {
    const result = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: `Topic: "${topic}". Generate 8 concise flashcards.` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  front: { type: Type.STRING },
                  back: { type: Type.STRING }
                },
                required: ["front", "back"]
              }
            }
          },
          required: ["flashcards"]
        }
      }
    });

    res.json(JSON.parse(result.text || "{\"flashcards\":[]}"));
  } catch (error) {
    handleAIError(error, res);
  }
});

app.post("/api/ai/analyze-pyq", async (req, res) => {
  const { textContent } = req.body;
  if (!textContent) return res.status(400).json({ error: "Missing content" });
  try {
    const result = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: `Topics, weight, diff from exam snippet: "${textContent.substring(0, 1000)}".` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            repeatedQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            frequentlyAskedTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
            topicWeightage: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  weight: { type: Type.STRING }
                },
                required: ["topic", "weight"]
              }
            },
            difficultyAnalysis: { type: Type.STRING },
            predictedQuestions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["frequentlyAskedTopics", "topicWeightage"]
        }
      }
    });

    res.json(JSON.parse(result.text || "{}"));
  } catch (error) {
    handleAIError(error, res);
  }
});

app.post("/api/ai/mentor", async (req, res) => {
  const { message, context } = req.body;
  if (!message) return res.status(400).json({ error: "Missing message" });
  try {
    const result = await ai.models.generateContent({
      model: PRO_MODEL,
      contents: [{ role: "user", parts: [{ text: `Expert Mentor. Context: ${JSON.stringify(context)}. User: "${message}". Reply concisely in markdown.` }] }],
    });

    res.json({ reply: result.text });
  } catch (error) {
    handleAIError(error, res);
  }
});

app.post("/api/ai/mind-map", async (req, res) => {
  const { topic } = req.body;
  if (!topic) return res.status(400).json({ error: "Missing topic" });
  try {
    const result = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: `Hierarchy for mind map: "${topic}".` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            children: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  children: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING }
                      }
                    }
                  }
                }
              }
            }
          },
          required: ["name", "children"]
        }
      }
    });

    res.json(JSON.parse(result.text || "{}"));
  } catch (error) {
    handleAIError(error, res);
  }
});

app.post("/api/ai/daily-challenge", async (req, res) => {
  const { subject } = req.body;
  if (!subject) return res.status(400).json({ error: "Missing subject" });
  try {
    const result = await ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: [{ role: "user", parts: [{ text: `1 complex challenge MCQ for "${subject}".` }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
            explanation: { type: Type.STRING }
          },
          required: ["question", "options", "correctAnswer", "explanation"]
        }
      }
    });

    res.json(JSON.parse(result.text || "{}"));
  } catch (error) {
    handleAIError(error, res);
  }
});

// JSON fallback for API routes to prevent HTML response
app.all("/api/*", (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.path}` });
});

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
    console.log(`mouNova AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
