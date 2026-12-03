/**
 * Server log without personal data: only where it happened and the technical
 * error code/message. Never pass form values, names, emails or phones here.
 */
export function logError(scope: string, error: unknown) {
  const detail =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === "object" && error !== null && "code" in error
        ? `code ${String((error as { code: unknown }).code)}`
        : "unknown error";
  console.error(`[${scope}] ${detail.slice(0, 300)}`);
}
