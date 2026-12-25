const {
    simulateBall
} = require("../services/simulator.service");

let timer = null;
let running = false;

function startSimulator(interval = 3000) {
    if (timer) {
        return;
    }

    timer = setInterval(async () => {
        if (running) {
            return;
        }

        running = true;

        try {
            const event = await simulateBall("demo");

            console.log(
                `[Ball ${event.seq}]`,
                event.battingTeam,
                `${event.scoreboard.runs}/${event.scoreboard.wickets}`,
                `(${event.scoreboard.overs} overs)`
            );

        } catch (error) {
            console.error(
                "Simulator error:",
                error.message
            );

        } finally {
            running = false;
        }

    }, interval);

    console.log("Demo match simulator started");
}


async function stopSimulator() {
    clearInterval(timer);
    timer = null;

    while (running) {
        await new Promise(resolve =>
            setTimeout(resolve, 50)
        );
    }

    console.log("Demo match simulator stopped");
}


module.exports = {
    startSimulator,
    stopSimulator
};