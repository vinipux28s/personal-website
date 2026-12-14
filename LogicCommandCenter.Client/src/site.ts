/** Apex production hosts only — not preview.*.oleksandr-vinichenko.{com,xyz} */
export function isProductionSite(): boolean {
  const host = window.location.hostname
  return (
    host === 'oleksandr-vinichenko.com' ||
    host === 'www.oleksandr-vinichenko.com' ||
    host === 'oleksandr-vinichenko.xyz' ||
    host === 'www.oleksandr-vinichenko.xyz'
  )
}
