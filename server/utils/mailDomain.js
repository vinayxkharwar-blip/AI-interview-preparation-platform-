import { Resolver } from 'node:dns/promises';

const establishedProviders = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com']);
const resolver = new Resolver({ timeout: 2000, tries: 2 });

async function records(lookup) {
  try {
    return await lookup();
  } catch (error) {
    if (error.code === 'ENODATA' || error.code === 'ENOTFOUND') return [];
    throw error;
  }
}

export async function acceptsMail(domain, dns = resolver) {
  if (establishedProviders.has(domain.toLowerCase())) return true;
  const mx = await records(() => dns.resolveMx(domain));
  if (mx.length) return mx.some(({ exchange }) => exchange && exchange !== '.');

  // SMTP falls back to the domain's own address when no MX is published.
  const ipv4 = await records(() => dns.resolve4(domain));
  if (ipv4.length) return true;
  return (await records(() => dns.resolve6(domain))).length > 0;
}
