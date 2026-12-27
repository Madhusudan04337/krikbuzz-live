
require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const http = require("http");
const path = require("path");
const fs = require("fs");

const pool = require("./config/db");
const {
    acquireInstanceLock,
    releaseInstanceLock
} = require("./config/instanceLock");
const authRoutes = require("./routes/auth.routes");
const matchRoutes = require("./routes/match.routes");

const {
    startSimulator,
    stopSimulator
} = require("./simulator/simulator");

const {
    stopCommentaryProcessor
} = require("./services/commentary.processor");

const {
    initializeWebSocket
} = require("./websocket/ws.server");

const app = express();
const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
let wss = null;
let shuttingDown = false;

app.disable("x-powered-by");

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:"],
                connectSrc: ["'self'"],
                upgradeInsecureRequests:
                    process.env.NODE_ENV === "production"
                        ? []
                        : null
            }
        },
        strictTransportSecurity:
            process.env.NODE_ENV === "production"
                ? undefined
                : false
    })
);


// Middleware
app.use(cors({
    origin: (origin, callback) => {
        callback(
            null,
            Boolean(
                origin &&
                origin === process.env.FRONTEND_ORIGIN
            )
        );
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600
}));

app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

// Unknown API endpoints
app.use("/api", (req, res) => {
    res.status(404).json({
        error: "API endpoint not found"
    });
});

// Frontend production build
const frontendPath = path.resolve(
    __dirname,
    "../../frontend/dist"
);

const frontendIndex = path.join(
    frontendPath,
    "index.html"
);

if (fs.existsSync(frontendIndex)) {
    app.use(express.static(frontendPath));

    // React SPA fallback (Express 5 syntax)
    app.get("/{*splat}", (req, res) => {
        res.sendFile(frontendIndex);
    });

    console.log("Frontend production build detected");
} else {
    app.get("/", (req, res) => {
        res.send("Server is running");
    });
}


async function shutdown(signal) {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;

    console.log(`\n${signal} received. Shutting down...`);

    const forceShutdown = setTimeout(() => {
        console.error("Shutdown timeout exceeded");
        process.exit(1);
    }, 30000);

    forceShutdown.unref();

    try {
        const httpClosed = new Promise((resolve, reject) => {
            server.close(error => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });

        const websocketClosed = new Promise(resolve => {
            if (!wss) {
                resolve();
                return;
            }

            wss.close(resolve);

            for (const socket of wss.clients) {
                socket.terminate();
            }
        });

        await Promise.all([
            httpClosed,
            websocketClosed,
            stopSimulator()
        ]);

        console.log("HTTP and WebSocket servers closed");

        await stopCommentaryProcessor();

        await releaseInstanceLock();

        await pool.end();

        console.log("PostgreSQL connection pool closed");

        clearTimeout(forceShutdown);

        console.log("Graceful shutdown completed");

        process.exit(0);

    } catch (error) {
        console.error("Shutdown failed:", error.message);

        process.exit(1);
    }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

// Server initialization
async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is required");
        }

        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully");

        await acquireInstanceLock();

        wss = initializeWebSocket(server);

        server.on("error", (error) => {
            console.error("HTTP server error:", error.message);
            process.exit(1);
        });

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);

            startSimulator(3000);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);

        try {
            await releaseInstanceLock();
        } finally {
            await pool.end();
            process.exit(1);
        }
    }
}

startServer();
