class TaskQueue {
    constructor({
        concurrency = 2,
        maxPending = 20
    } = {}) {
        if (
            !Number.isInteger(concurrency) ||
            concurrency < 1 ||
            !Number.isInteger(maxPending) ||
            maxPending < 1
        ) {
            throw new Error("Invalid queue configuration");
        }

        this.concurrency = concurrency;
        this.maxPending = maxPending;

        this.pending = [];
        this.active = 0;
    }

    enqueue(task) {
        if (typeof task !== "function") {
            throw new Error("Task must be a function");
        }

        if (this.pending.length >= this.maxPending) {
            return false;
        }

        this.pending.push(task);

        this.process();

        return true;
    }

    process() {
        while (
            this.active < this.concurrency &&
            this.pending.length > 0
        ) {
            const task = this.pending.shift();

            this.active++;

            Promise.resolve()
                .then(task)
                .catch(error => {
                    console.error(
                        "[Background Task Error]",
                        error.message
                    );
                })
                .finally(() => {
                    this.active--;

                    this.process();
                });
        }
    }

    getStats() {
        return {
            active: this.active,
            pending: this.pending.length,
            concurrency: this.concurrency,
            maxPending: this.maxPending
        };
    }
}

module.exports = {
    TaskQueue
};