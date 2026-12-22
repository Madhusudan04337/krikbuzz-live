const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const userRepository = require("../repositories/user.repository");

function generateToken(user) {
    return jwt.sign(
        { sub: user.id },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            algorithm: "HS256"
        }
    );
}

async function signup(name, email, password) {
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await userRepository.createUser(
        name,
        email,
        passwordHash
    );

    return {
        token: generateToken(user),
        user
    };
}

async function login(email, password) {
    const user = await userRepository.findByEmail(email);

    if (!user) {
        return null;
    }

    const isValid = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isValid) {
        return null;
    }

    const { password_hash, ...safeUser } = user;

    return {
        token: generateToken(safeUser),
        user: safeUser
    };
}

module.exports = { signup, login };