import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { requireAuth, AuthRequest } from "./src/middleware/auth.ts";
import { createIdCard, getCardsByUser, getAllCards, updateCardStatus } from "./src/db/cards.ts";
import { db } from "./src/db/index.ts";
import { users, designations } from "./src/db/schema.ts";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || 'secret-key-1234';

async function seedAdmin() {
  try {
    const existingAdmin = await db.select().from(users).where(eq(users.username, 'admin'));
    if (existingAdmin.length === 0) {
      const passwordHash = await bcrypt.hash('admin123', 10);
      await db.insert(users).values({
        username: 'admin',
        passwordHash,
        role: 'admin'
      });
      console.log("Seeded admin account");
    }

    const existingUnit = await db.select().from(users).where(eq(users.username, 'unit1'));
    if (existingUnit.length === 0) {
      const passwordHash = await bcrypt.hash('unit123', 10);
      await db.insert(users).values({
        username: 'unit1',
        passwordHash,
        role: 'unit'
      });
      console.log("Seeded unit1 account");
    }
  } catch (error) {
    console.error("Database connection or seeding failed. Check your database configuration.", error);
  }
}

async function startServer() {
  await seedAdmin().catch(console.error);

  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/designations", requireAuth, async (req, res) => {
    try {
      const allDesignations = await db.select().from(designations);
      res.json(allDesignations);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/designations/:id", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      await db.delete(designations).where(eq(designations.id, parseInt(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/designations/:id", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      await db.update(designations).set({ name: req.body.name }).where(eq(designations.id, parseInt(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/bulk/designations", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      const { items } = req.body; // array of strings
      if (!items || !Array.isArray(items)) return res.status(400).json({ error: "items array required" });
      
      const newDesignations = items.filter(d => d.trim()).map(d => ({ name: d.trim() }));
      if (newDesignations.length > 0) {
          await db.insert(designations).values(newDesignations).onConflictDoNothing({ target: designations.name });
      }
      res.json({ success: true, count: newDesignations.length });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/bulk/units", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      const { items } = req.body; // array of { username, password, unitName?, districtName? }
      if (!items || !Array.isArray(items)) return res.status(400).json({ error: "items array required" });
      
      let count = 0;
      for (const item of items) {
        if (!item.username || !item.password) continue;
        const exists = await db.select().from(users).where(eq(users.username, item.username));
        if (exists.length === 0) {
          const passwordHash = await bcrypt.hash(item.password, 10);
          await db.insert(users).values({ 
            username: item.username, 
            passwordHash, 
            role: 'unit',
            unitName: item.unitName || null,
            districtName: item.districtName || null
          });
          count++;
        }
      }
      res.json({ success: true, count });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/units", requireAuth, async (req: AuthRequest, res) => {
    try {
      const allUnits = await db.select({
        username: users.username,
        unitName: users.unitName,
        districtName: users.districtName
      }).from(users).where(eq(users.role, 'unit'));
      res.json(allUnits);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/units/:username", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      await db.delete(users).where(eq(users.username, req.params.username));
      res.json({ success: true });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/units/:username", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') return res.status(403).json({ error: "Forbidden" });
      const { unitName, districtName } = req.body;
      await db.update(users).set({ unitName, districtName }).where(eq(users.username, req.params.username));
      res.json({ success: true });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  // Authenticate user & return JWT
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const userRecords = await db.select().from(users).where(eq(users.username, username));
      
      if (!userRecords.length) {
        return res.status(401).json({ error: "Invalid username or password" });
      }
      
      const user = userRecords[0];
      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid username or password" });
      }

      const token = jwt.sign({ username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '12h' });
      res.json({ token, user: { username: user.username, role: user.role } });
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message });
    }
  });

  // Return current user session via JWT
  app.get("/api/auth/me", requireAuth, async (req: AuthRequest, res) => {
    res.json({ user: req.user });
  });

  // Application for a new ID card
  app.post("/api/cards/bulk-delete", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user || req.user.role !== 'admin') throw new Error("Unauthorized");
      const { ids } = req.body;
      if (!ids || !Array.isArray(ids)) {
         return res.status(400).json({ error: "Invalid ids" });
      }
      
      const { db } = await import('./src/db/index.ts');
      const { idCards } = await import('./src/db/schema.ts');
      const { inArray } = await import('drizzle-orm');
      
      await db.delete(idCards).where(inArray(idCards.id, ids));
      res.json({ success: true });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message || "Delete failed" });
    }
  });

  app.post("/api/cards/bulk-status", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user || req.user.role !== 'admin') throw new Error("Unauthorized");
      const { ids, status } = req.body;
      if (!ids || !Array.isArray(ids) || !status) {
         return res.status(400).json({ error: "Invalid ids or status" });
      }
      
      const { db } = await import('./src/db/index.ts');
      const { idCards } = await import('./src/db/schema.ts');
      const { inArray } = await import('drizzle-orm');
      
      await db.update(idCards).set({ status, updatedAt: new Date() }).where(inArray(idCards.id, ids));
      res.json({ success: true });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message || "Status update failed" });
    }
  });

  app.get("/api/cards/search", requireAuth, async (req: AuthRequest, res) => {
    try {
      const q = req.query.q as string;
      if (!q) {
        return res.status(400).json({ error: "Missing query parameter 'q'" });
      }
      const { searchPreviousApplication } = await import('./src/db/cards.ts');
      const card = await searchPreviousApplication(q);
      
      if (!card) {
        return res.status(404).json({ error: "No previous application found" });
      }
      
      return res.json(card);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Search failed" });
    }
  });

  app.post("/api/cards", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) throw new Error("No user in request");
      
      const { checkActiveApplication } = await import('./src/db/cards.ts');
      const hasActive = await checkActiveApplication(req.body.penNumber, req.body.idNumber);
      if (hasActive) {
        return res.status(400).json({ error: "An active application already exists for this employee. Please wait until the current request is closed (Issued or Rejected)." });
      }

      const newCardData = { ...req.body, userId: req.user.username };
      delete newCardData.createdAt;
      delete newCardData.updatedAt;
      const card = await createIdCard(newCardData);
      res.json(card);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: error.message || "Failed to create card map" });
    }
  });

  // Get active cards for current user
  app.get("/api/cards", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) throw new Error("No user in request");
      if (req.user.role === 'admin') {
         const cards = await getAllCards();
         res.json(cards);
      } else {
         const cards = await getCardsByUser(req.user.username);
         res.json(cards);
      }
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to get cards" });
    }
  });

  app.get("/api/cards/:id", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) throw new Error("No user in request");
      const { getCardById } = await import('./src/db/cards.ts');
      const card = await getCardById(parseInt(req.params.id));
      if (!card) return res.status(404).json({ error: "Card not found" });
      if (req.user.role !== 'admin' && card.userId !== req.user.username) return res.status(403).json({ error: "Unauthorized" });
      res.json(card);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to get card" });
    }
  });

  app.put("/api/cards/:id", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) throw new Error("No user in request");
      const { getCardById, updateCard } = await import('./src/db/cards.ts');
      
      const currentCard = await getCardById(parseInt(req.params.id));
      if (!currentCard) return res.status(404).json({ error: "Card not found" });

      if (req.user.role !== 'admin' && currentCard.userId !== req.user.username) {
        res.status(403).json({ error: "Unauthorized" });
        return;
      }
      
      const updatePayload = { ...req.body };
      delete updatePayload.createdAt;
      delete updatePayload.updatedAt;
      const card = await updateCard(parseInt(req.params.id), updatePayload);
      res.json(card);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to update card" });
    }
  });

  app.patch("/api/cards/:id", requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) throw new Error("No user in request");
      if (req.user.role !== 'admin') {
        res.status(403).json({ error: "Unauthorized" });
        return;
      }
      const { updateCard } = await import('./src/db/cards.ts');
      const updateData: any = { ...req.body };
      delete updateData.createdAt;
      delete updateData.updatedAt;
      
      if (req.body.status === 'issued') {
         const now = new Date();
         updateData.issuedOn = `${now.getDate().toString().padStart(2, '0')}-${(now.getMonth()+1).toString().padStart(2, '0')}-${now.getFullYear()}`;
      }
      
      const card = await updateCard(parseInt(req.params.id), updateData);
      res.json(card);
    } catch (error: any) {
      console.error(error);
      res.status(500).json({ error: "Failed to update card status" });
    }
  });

  // Vite middleware for development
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
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
