declare module 'bun:test' {
  export function describe(name: string, callback: () => void): void
  export function test(name: string, callback: () => void | Promise<void>): void
  export function expect(value: unknown): {
    toBe(expected: unknown): void
    rejects: {
      toMatchObject(expected: Record<string, unknown>): Promise<void>
      toThrow(expected?: unknown): Promise<void>
    }
  }
}
