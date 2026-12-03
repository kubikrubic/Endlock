declare namespace NodeJS {
    interface Process {
        parentPort?: {
            postMessage(message: unknown): void
        }
    }
}