import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Hardcoded initial 10 bins matching realistic city areas
let bins = [
  { id: "BIN-001", area: "Central Market Plaza", level: 92, status: "Overflow Risk" as const, lastCollected: "Today 8:30 AM" },
  { id: "BIN-002", area: "West End Shopping Plaza", level: 45, status: "Normal" as const, lastCollected: "Yesterday 4:15 PM" },
  { id: "BIN-003", area: "Green Gardens Eco Park", level: 12, status: "Normal" as const, lastCollected: "Today 7:00 AM" },
  { id: "BIN-004", area: "Tech Hub Campus Lane", level: 78, status: "Nearly Full" as const, lastCollected: "Today 10:45 AM" },
  { id: "BIN-005", area: "Metro Central Entrance", level: 88, status: "Overflow Risk" as const, lastCollected: "Today 9:15 AM" },
  { id: "BIN-006", area: "Public Library Square", level: 58, status: "Normal" as const, lastCollected: "Yesterday 2:00 PM" },
  { id: "BIN-007", area: "East Harbour Dockyards", level: 31, status: "Normal" as const, lastCollected: "Today 6:30 AM" },
  { id: "BIN-008", area: "Food Street Alleyway", level: 95, status: "Overflow Risk" as const, lastCollected: "Today 11:00 AM" },
  { id: "BIN-009", area: "City Hall Boulevard", level: 52, status: "Normal" as const, lastCollected: "Yesterday 5:30 PM" },
  { id: "BIN-010", area: "Park Lane Walkway", level: 72, status: "Nearly Full" as const, lastCollected: "Today 8:00 AM" }
];

// Helper to determine status from level
function determineStatus(level: number): 'Normal' | 'Nearly Full' | 'Overflow Risk' {
  if (level > 85) return "Overflow Risk";
  if (level > 60) return "Nearly Full";
  return "Normal";
}

// Lazy initialization helper for Google Gen AI
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY is not configured in environment variables or user secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// API Routes

// 1. Get all bins
app.get("/api/bins", (req, res) => {
  res.json(bins);
});

// 2. Simulate level changes
app.post("/api/bins/simulate", (req, res) => {
  bins = bins.map(bin => {
    // Generate a realistic fluctuation between -15% and +20%
    const change = Math.floor(Math.random() * 36) - 15;
    let newLevel = Math.max(0, Math.min(100, bin.level + change));
    return {
      ...bin,
      level: newLevel,
      status: determineStatus(newLevel)
    };
  });
  res.json(bins);
});

// 3. Update single bin level manually (for admin slider adjustment)
app.post("/api/bins/update-level", (req, res) => {
  const { id, level } = req.body;
  const parsedLevel = parseInt(level, 10);
  if (isNaN(parsedLevel) || parsedLevel < 0 || parsedLevel > 100) {
    return res.status(400).json({ error: "Invalid level value. Must be between 0 and 100." });
  }

  let updated = false;
  bins = bins.map(bin => {
    if (bin.id === id) {
      updated = true;
      return {
        ...bin,
        level: parsedLevel,
        status: determineStatus(parsedLevel)
      };
    }
    return bin;
  });

  if (!updated) {
    return res.status(404).json({ error: "Bin not found." });
  }
  res.json(bins);
});

// 4. Dispatch Collection for a bin
app.post("/api/bins/collect", (req, res) => {
  const { id } = req.body;
  let updated = false;
  
  const now = new Date();
  let hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const timeStr = `Today ${hours}:${minutes} ${ampm}`;

  bins = bins.map(bin => {
    if (bin.id === id) {
      updated = true;
      return {
        ...bin,
        level: Math.floor(Math.random() * 8), // Reset to 0-7%
        status: "Normal" as const,
        lastCollected: timeStr
      };
    }
    return bin;
  });

  if (!updated) {
    return res.status(404).json({ error: "Bin not found." });
  }
  res.json(bins);
});

// 5. Generate AI Recommendations using Gemini API
app.get("/api/recommendations", async (req, res) => {
  const attentionRequiredBins = bins.filter(b => b.level > 60);

  // If no bins need attention, return empty suggestions list
  if (attentionRequiredBins.length === 0) {
    return res.json([]);
  }

  try {
    const ai = getGeminiClient();
    const prompt = `You are an expert AI Smart City Waste Coordinator.
Below is the real-time status data for waste bins that currently exceed 60% capacity (Nearly Full or Overflow Risk).

Bins Needing Attention:
${JSON.stringify(attentionRequiredBins, null, 2)}

Task:
Generate precise, highly realistic, and natural recommendations for each bin to optimize garbage dispatch schedules.
Your suggestions should feel intelligent, contextual, and realistic. Use instructions like:
- "Collect within the next hour due to extreme overflow risk."
- "Schedule for the evening collection run."
- "Increase weekend monitoring due to local events nearby."
- "Monitor tomorrow morning to check rate of filling."

Provide the response strictly as a JSON array matching the structure:
[
  {
    "binId": "string (the exact ID of the bin)",
    "area": "string (the area name)",
    "level": number (the current level of the bin),
    "recommendation": "string (your natural language custom recommendation)",
    "priority": "string (High, Medium, or Low depending on urgency)"
  }
]`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              binId: { type: Type.STRING },
              area: { type: Type.STRING },
              level: { type: Type.NUMBER },
              recommendation: { type: Type.STRING },
              priority: { 
                type: Type.STRING,
                description: "Urgency level: High, Medium, or Low"
              }
            },
            required: ["binId", "area", "level", "recommendation", "priority"]
          }
        }
      }
    });

    const parsedRecommendations = JSON.parse(response.text || "[]");
    res.json(parsedRecommendations);

  } catch (error: any) {
    console.error("Error generating recommendations via Gemini:", error.message);
    
    // Professional fallback in case API Key is missing or service is offline
    const fallbackRecommendations = attentionRequiredBins.map(bin => {
      let recText = "";
      let priority: 'High' | 'Medium' | 'Low' = 'Low';
      
      if (bin.status === "Overflow Risk") {
        recText = `Dispatch collection truck immediately to ${bin.area}. Fill level of ${bin.level}% indicates high probability of litter spillover.`;
        priority = 'High';
      } else {
        recText = `Plan collection for ${bin.area} within the next 4 hours. Bin is nearly full (${bin.level}%).`;
        priority = 'Medium';
      }
      
      return {
        binId: bin.id,
        area: bin.area,
        level: bin.level,
        recommendation: recText,
        priority
      };
    });
    
    res.json(fallbackRecommendations);
  }
});

// 6. AI Chatbot endpoint
app.post("/api/chat", async (req, res) => {
  const { message, history = [] } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required." });
  }

  // Calculate stats to enrich system context
  const total = bins.length;
  const normal = bins.filter(b => b.level <= 60).length;
  const nearlyFull = bins.filter(b => b.level > 60 && b.level <= 85).length;
  const overflow = bins.filter(b => b.level > 85).length;
  const maxLevelBin = [...bins].sort((a, b) => b.level - a.level)[0];

  const systemInstruction = `You are the Smart Waste Collection & Overflow Bin Agent, a professional AI smart city consultant built for waste management.
You are running as an interactive demonstration in the Google AI Agent Builder Series.
Your tone is helpful, analytical, clean, and professional. Keep answers punchy and easy for a student or developer to understand.

You have live context of 10 waste bins currently scattered across the city:
${JSON.stringify(bins, null, 2)}

Summary Stats:
- Total Bins: ${total}
- Normal Bins (0-60%): ${normal}
- Nearly Full Bins (61-85%): ${nearlyFull}
- Overflow Risk Bins (86-100%): ${overflow}
- Highest Waste Bin: ${maxLevelBin.area} at ${maxLevelBin.level}% capacity (${maxLevelBin.id})

Guidelines:
- Answer user queries directly. If they ask "Which bins need immediate collection?", list the Overflow Risk bins.
- Use markdown tables, bold highlights, or bullet lists to display data attractively.
- Suggest actions such as triggering a "Dispatch Collection" or using the "Simulate Levels" button to change data states.
- If asked about yourself, tell them you are a Gemini-powered coordinator agent.
- Keep your answers concise, engaging, and professional. Do not use overly long paragraphs.`;

  try {
    const ai = getGeminiClient();
    
    // Build chat structure
    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    // Send history messages first to load context (if any)
    for (const h of history) {
      if (h.sender === 'user') {
        await chat.sendMessage({ message: h.text });
      }
    }

    const response = await chat.sendMessage({ message: message });
    res.json({ text: response.text });

  } catch (error: any) {
    console.error("Error with chat assistant Gemini:", error.message);
    
    // Graceful, smart fallback for offline/unconfigured environments
    let fallbackText = "";
    const lowerMsg = message.toLowerCase();

    if (lowerMsg.includes("immediate") || lowerMsg.includes("overflow") || lowerMsg.includes("risk")) {
      const overflowBins = bins.filter(b => b.level > 85);
      if (overflowBins.length > 0) {
        fallbackText = `According to our real-time smart telemetry, there are **${overflowBins.length} bins** at critical overflow risk that need immediate service:\n\n` +
          overflowBins.map(b => `- **${b.id} (${b.area})** is at **${b.level}%** capacity (Last collected: ${b.lastCollected})`).join("\n") +
          `\n\n*Suggestion: You can click the "Dispatch Truck" button on the dashboard card to clear these bins instantly!*`;
      } else {
        fallbackText = `Great news! There are currently **no bins** at critical overflow risk (level > 85%). All waste containers are operating within manageable limits.`;
      }
    } else if (lowerMsg.includes("nearly") || lowerMsg.includes("full")) {
      const nearlyFullBins = bins.filter(b => b.level > 60 && b.level <= 85);
      if (nearlyFullBins.length > 0) {
        fallbackText = `There are **${nearlyFullBins.length} bins** currently classified as **Nearly Full** (61% - 85%):\n\n` +
          nearlyFullBins.map(b => `- **${b.id} (${b.area})** is at **${b.level}%** capacity`).join("\n") +
          `\n\nWe should schedule collection runs for these areas soon before they hit the critical limit.`;
      } else {
        fallbackText = `We currently have **0 bins** in the Nearly Full state (61% - 85%). The system is fully optimal!`;
      }
    } else if (lowerMsg.includes("highest") || lowerMsg.includes("max")) {
      fallbackText = `The container with the highest waste accumulation is **${maxLevelBin.id}** located at **${maxLevelBin.area}**, which is currently at **${maxLevelBin.level}%** capacity. Its status is **${maxLevelBin.status}**.`;
    } else if (lowerMsg.includes("summary") || lowerMsg.includes("today") || lowerMsg.includes("how many")) {
      fallbackText = `### City Waste Collection Summary 📊\n\n` +
        `Here is the health status breakdown of our smart bin infrastructure:\n\n` +
        `- **Total Monitored Containers**: ${total}\n` +
        `- **🟢 Normal Status (0-60%)**: ${normal} bins\n` +
        `- **🟡 Nearly Full (61-85%)**: ${nearlyFull} bins\n` +
        `- **🔴 Overflow Risk (86-100%)**: ${overflow} bins\n\n` +
        `**Operational Directive**: Focus immediate routing on **${maxLevelBin.area}** (${maxLevelBin.level}%). *You can simulate sensor updates by clicking the "Simulate Levels" button on the dashboard.*`;
    } else {
      fallbackText = `Hello! I'm the Smart Waste Agent assistant. I can answer your questions about the city's waste bin statuses, identify bins needing collection, and summarize our operational performance.\n\n` +
        `Feel free to ask me:\n` +
        `- *"Which bins need immediate collection?"*\n` +
        `- *"How many bins are nearly full?"*\n` +
        `- *"Give me today's waste collection summary."*\n` +
        `- *"Which area has the highest waste level?"*`;
    }

    res.json({ text: fallbackText });
  }
});

// Setup Vite or Static serve based on Environment
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Waste Collection Server running on http://localhost:${PORT}`);
  });
}

startServer();
