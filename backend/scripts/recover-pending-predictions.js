require("dotenv").config();

const pool = require("../src/config/db");

const {
    settleOverPredictions
} = require(
    "../src/services/prediction.settlement.service"
);

async function recoverPendingPredictions() {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Coordinate with the running simulator.
        await client.query(
            `SELECT id
             FROM matches
             ORDER BY id
             FOR UPDATE`
        );

        const result = await client.query(
            `SELECT
                p.innings_id,
                p.over_number,
                i.status AS innings_status,
                COUNT(b.id) AS deliveries,
                COUNT(b.id) FILTER (
                    WHERE b.is_legal
                ) AS legal_balls
             FROM predictions p
             JOIN innings i
                ON i.id = p.innings_id
             LEFT JOIN balls b
                ON b.innings_id = p.innings_id
                AND b.over_number = p.over_number
             WHERE p.status = 'pending'
             GROUP BY
                p.innings_id,
                p.over_number,
                i.status`
        );

        let recovered = 0;

        for (const row of result.rows) {
            const deliveries = Number(row.deliveries);
            const legalBalls = Number(row.legal_balls);

            const inningsCompleted =
                row.innings_status === "completed";

            if (inningsCompleted && deliveries === 0) {
                const updated = await client.query(
                    `UPDATE predictions
                     SET points = 0,
                         status = 'settled'
                     WHERE innings_id = $1
                     AND over_number = $2
                     AND status = 'pending'`,
                    [row.innings_id, row.over_number]
                );

                recovered += updated.rowCount;
                continue;
            }

            if (legalBalls >= 6 || inningsCompleted) {
                const settlement =
                    await settleOverPredictions(
                        client,
                        row.innings_id,
                        row.over_number
                    );

                recovered += settlement.settledCount;

                console.log("Recovered:", settlement);
            }
        }

        await client.query("COMMIT");

        console.log(
            "Total recovered predictions:",
            recovered
        );

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
}

recoverPendingPredictions()
    .catch(error => {
        console.error("Recovery failed:", error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());