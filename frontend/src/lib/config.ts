export function getApiUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined') {
    const url = new URL(window.location.origin);
    url.port = '3001';

    return url.origin;
  }

  return 'http://localhost:3001';
}

export function getSocketUrl(): string {
  return `${getApiUrl()}/game`;
}
