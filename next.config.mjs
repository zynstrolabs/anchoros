/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['horizon.stellar.org', 'horizon-testnet.stellar.org'],
  },
  env: {
    STELLAR_NETWORK: process.env.STELLAR_NETWORK || 'TESTNET',
    STELLAR_HORIZON_URL: process.env.STELLAR_HORIZON_URL || 'https://horizon-testnet.stellar.org',
    STELLAR_SOROBAN_URL: process.env.STELLAR_SOROBAN_URL || 'https://soroban-testnet.stellar.org',
  },
};
export default nextConfig;
