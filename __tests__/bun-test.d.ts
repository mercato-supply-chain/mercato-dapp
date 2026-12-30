declare module 'bun:test' {
  export const mock: { module(name: string, factory: () => unknown): void }
  export function describe(name: string, callback: () => void): void
  export function test(name: string, callback: () => void | Promise<void>): void
  export { test as it }
  export function afterEach(callback: () => void | Promise<void>): void
  export function expect(value: unknown): {
    toBe<T = unknown>(expected: T): void
    toBeInstanceOf(expected: abstract new (...args: never[]) => unknown): void
    toThrow(expected?: unknown): void
    toMatch(expected: string | RegExp): void
    toEqual(expected: unknown): void
    toHaveLength(expected: number): void
    toBeLessThan(expected: number): void
    rejects: {
      toMatchObject(expected: Record<string, unknown>): Promise<void>
      toThrow(expected?: unknown): Promise<void>
    }
  }
}
