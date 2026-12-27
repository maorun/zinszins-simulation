/**
 * Domain utility types
 */

/**
 * Readonly record type
 * Useful for constant lookups
 */
export type ReadonlyRecord<K extends string | number | symbol, V> = Readonly<Record<K, V>>
