
const express = require("express");
const authController = require("../controllers/auth.controller");

const {
    loginRateLimit,
    signupRateLimit
} = require("../middleware/authRateLimit.middleware");

const router = express.Router();

router.post(
    "/signup",
    signupRateLimit,
    authController.signup
);

router.post(
    "/login",
    loginRateLimit,
    authController.login
);

module.exports = router;
