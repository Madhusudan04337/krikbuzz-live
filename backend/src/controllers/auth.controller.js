const authService = require("../services/auth.service");

function isValidEmail(email) {
    return typeof email === "string" &&
        email.length <= 255 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function signup(req, res) {
    try {
        const { name, email, password } = req.body || {};

        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.trim().length > 100 ||
            !isValidEmail(email) ||
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                error: "Invalid name, email or password"
            });
        }

        const result = await authService.signup(
            name.trim(),
            email.trim().toLowerCase(),
            password
        );

        return res.status(201).json(result);

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                error: "Email already registered"
            });
        }

        console.error("Signup failed:", error.message);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body || {};

        if (
            !isValidEmail(email) ||
            typeof password !== "string" ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                error: "Invalid email or password"
            });
        }

        const result = await authService.login(
            email.trim().toLowerCase(),
            password
        );

        if (!result) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        return res.status(200).json(result);

    } catch (error) {
        console.error("Login failed:", error.message);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

module.exports = { signup, login };