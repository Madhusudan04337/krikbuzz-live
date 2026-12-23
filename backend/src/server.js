require("dotenv").config();

const express = require("express");
const http = require("http");

const pool = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const matchRoutes = require("./routes/match.routes");

const { startSimulator } = require("./simulator/simulator");

const {
    initializeWebSocket
} = require("./websocket/ws.server");

const app = express();
const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

// Middleware
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

app.get("/", (req, res) => {
    res.send("Server is running");
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

// Server initialization
async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is required");
        }

        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully");

        initializeWebSocket(server);

        server.on("error", (error) => {
            console.error("HTTP server error:", error.message);
            process.exit(1);
        });

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);

            startSimulator(3000);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);

        await pool.end();

        process.exit(1);
    }
}

startServer();