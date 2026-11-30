// Extra hosts, such as a phone's view of this computer on Wi-Fi, allowed to load the dev server.
export function parseDevOrigins(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}
