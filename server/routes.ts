import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import createMemoryStore from "memorystore";
import { compare, hash } from "bcryptjs";
import OpenAI from "openai";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const MemoryStore = createMemoryStore(session);

declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Set up session middleware
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "default_secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
        secure: app.get("env") === "production",
      },
      store: new MemoryStore({
        checkPeriod: 86400000,
      }),
    })
  );

  // Auth Routes
  app.post(api.auth.register.path, async (req, res) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existingUser = await storage.getUserByUsername(input.username);
      
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await hash(input.password, 10);
      const user = await storage.createUser({
        ...input,
        password: hashedPassword,
      });

      req.session.userId = user.id;
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post(api.auth.login.path, async (req, res) => {
    try {
      const input = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(input.username);

      if (!user || !(await compare(input.password, user.password))) {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      req.session.userId = user.id;
      res.json(user);
    } catch (err) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get(api.auth.me.path, async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    res.json(user);
  });

  // Analysis Routes
  app.post(api.analysis.analyze.path, async (req, res) => {
    try {
      const { text } = api.analysis.analyze.input.parse(req.body);
      
      // OpenAI Classification
      const response = await openai.chat.completions.create({
        model: "gpt-5.2", // Using the best available model
        messages: [
          {
            role: "system",
            content: `You are an expert AI fake news detector. Analyze the following news text or headline. 
            Return a JSON object with:
            - label: "Real", "Fake", or "Suspicious"
            - confidence: number between 0 and 100
            - explanation: a concise summary (max 2 sentences) explaining why.
            
            Be critical and objective.`
          },
          { role: "user", content: text }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      
      // Fallback if parsing fails
      const label = result.label || "Suspicious";
      const confidence = result.confidence || 0;
      const explanation = result.explanation || "Could not determine.";

      // Save to database only if user is logged in
      const userId = req.session.userId || null; // null for Guest
      const analysisRecord = await storage.createAnalysis({
        userId,
        text,
        label,
        confidence,
        explanation
      });

      res.json(analysisRecord);

    } catch (err) {
      console.error("Analysis error:", err);
      res.status(500).json({ message: "Failed to analyze text" });
    }
  });

  app.get(api.analysis.history.path, async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    const history = await storage.getHistory(req.session.userId);
    res.json(history);
  });

  // Seeding
  if (app.get("env") === "development") {
    const existingUser = await storage.getUserByUsername("demo");
    if (!existingUser) {
      const hashedPassword = await hash("demo123", 10);
      const user = await storage.createUser({
        username: "demo",
        password: hashedPassword,
      });
      console.log("Seeded demo user: demo / demo123");

      await storage.createAnalysis({
        userId: user.id,
        text: "Breaking: Scientists discover water on the sun!",
        label: "Fake",
        confidence: 99,
        explanation: "This claim is scientifically impossible as the sun's surface temperature is far too high for liquid water to exist."
      });
    }
  }

  return httpServer;
}
