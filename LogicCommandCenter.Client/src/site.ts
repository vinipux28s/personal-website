/** Apex production host only — not preview.*.oleksandr-vinichenko.xyz */
export function isProductionSite(): boolean {
  const host = window.location.hostname
  return host === 'oleksandr-vinichenko.xyz' || host === 'www.oleksandr-vinichenko.xyz'
}
