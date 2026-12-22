const jwt = require("jsonwebtoken");
const userRepository = require("../repositories/user.repository");

async function authenticate(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Authentication required"
        });
    }

    const token = authorization.slice(7);

    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );
    } catch (error) {
        return res.status(401).json({
            error: "Invalid or expired token"
        });
    }

    try {
        const user = await userRepository.findById(decoded.sub);

        if (!user) {
            return res.status(401).json({
                error: "User not found"
            });
        }

        req.user = user;

        next();

    } catch (error) {
        console.error("Authentication failed:", error.message);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
}

function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: "Authentication required"
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: "Access forbidden"
            });
        }

        next();
    };
}

module.exports = { authenticate, authorize };