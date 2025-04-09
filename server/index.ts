import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { configurePassport } from "./auth/passport";
import authRoutes from "./auth/routes";
import { apiAuthentication } from "./auth/middleware";
import MemoryStore from "memorystore";
import { setupInitialUser } from "./auth/setup";
import { Server } from "http";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Create memory store for sessions
const MemoryStoreSession = MemoryStore(session);

// Configure session middleware
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  store: new MemoryStoreSession({
    checkPeriod: 86400000 // 24 hours in milliseconds
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production', // Only use secure cookies in production
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Initialize Passport.js
const passport = configurePassport();
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Register authentication routes
app.use('/api/auth', authRoutes);

// Protect API routes with authentication
app.use('/api', apiAuthentication);

// Function to start server with fallback ports
async function startServer(initialPort: number = 5000, maxRetries: number = 3): Promise<Server> {
  let port = initialPort;
  let retries = 0;
  
  while (retries < maxRetries) {
    try {
      const server = app.listen({
        port,
        host: "0.0.0.0",
        reusePort: true,
      });
      
      log(`serving on port ${port}`);
      return server;
    } catch (err: any) {
      if (err.code === 'EADDRINUSE') {
        log(`Port ${port} is in use, trying port ${port + 1}`);
        port++;
        retries++;
      } else {
        // For other errors, just throw
        throw err;
      }
    }
  }
  
  // If we've tried maxRetries ports and all are in use, throw an error
  throw new Error(`Cannot find an available port after trying ${maxRetries} ports`);
}

(async () => {
  // Set up initial admin user if no users exist
  await setupInitialUser();

  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  try {
    await startServer(Number(process.env.PORT || 5000));
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
})();
