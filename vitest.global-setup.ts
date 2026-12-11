// Fix the time zone for all test workers. Worker threads inherit the environment of
// this process when Vitest starts them. The golden master snapshots depend on it.
export default function setup(): void {
  process.env.TZ = 'UTC'
}
