/** Reports a CLI failure without exposing an internal stack trace. */
export function reportError(error: unknown): void {
    const detail = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${detail}`);
    process.exitCode = 1;
}

/** Runs a CLI action and converts rejected operations into user-facing errors. */
export async function runCommand(action: () => Promise<unknown>): Promise<void> {
    try {
        await action();
    } catch (error) {
        reportError(error);
    }
}
