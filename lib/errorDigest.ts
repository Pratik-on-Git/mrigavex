// Next's reference for a server error, the same one it logs. Safe to show, unlike the error itself.
// An error boundary can be given anything that was thrown, not only an Error.
export function errorDigest(error: unknown): string | undefined {
    const digest = error instanceof Error && "digest" in error ? error.digest : undefined
    return typeof digest === "string" ? digest : undefined
}
