const pool = require("./db");

const LOCK_ID = 734920261;

let lockClient = null;
let releasing = false;

async function acquireInstanceLock() {
    if (lockClient) {
        throw new Error("Instance lock already acquired");
    }

    const client = await pool.connect();

    client.on("error", (error) => {
        if (releasing) return;

        console.error(
            "Instance lock connection lost:",
            error.message
        );

        process.exit(1);
    });

    try {
        const result = await client.query(
            "SELECT pg_try_advisory_lock($1::bigint) AS acquired",
            [LOCK_ID]
        );

        if (!result.rows[0].acquired) {
            throw new Error(
                "Another Krikbuzz instance is already running"
            );
        }

        lockClient = client;

        console.log("Application instance lock acquired");

    } catch (error) {
        client.release(true);
        throw error;
    }
}

async function releaseInstanceLock() {
    if (!lockClient) return;

    releasing = true;

    const client = lockClient;
    lockClient = null;

    try {
        await client.query(
            "SELECT pg_advisory_unlock($1::bigint)",
            [LOCK_ID]
        );

        console.log("Application instance lock released");

    } finally {
        client.release(true);
    }
}

module.exports = {
    acquireInstanceLock,
    releaseInstanceLock
};