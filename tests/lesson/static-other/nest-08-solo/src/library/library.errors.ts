export const codeOf = (e: unknown): string | undefined => (e as { code?: string }).code
