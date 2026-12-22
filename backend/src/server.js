require("dotenv").config();

const express = require("express");
const pool = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const { startSimulator } = require("./simulator/simulator");
const matchRoutes = require("./routes/match.routes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);

app.get("/", (req, res) => {
    res.send("Server is running");
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);

async function startServer() {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is required");
        }

        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        await pool.end();
        process.exit(1);
    }
}

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    startSimulator(3000);
});

startServer();