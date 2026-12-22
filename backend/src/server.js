require("dotenv").config();

const express = require("express");
const pool = require("./config/db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/", (req, res) => {
    res.send("Server is running");
});

app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
});

async function startServer() {
    try {
        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Database connection failed:", error.message);
        await pool.end();
        process.exit(1);
    }
}

startServer();