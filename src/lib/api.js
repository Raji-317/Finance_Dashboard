export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export async function parseResponseError(res, fallback = 'Request failed') {
  try {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.msg) return data.msg;
      if (data?.message) return data.message;
    } else {
      const text = (await res.text()).trim();
      if (text && !text.startsWith('<')) return text;
    }
  } catch {
    // Ignore parse failure and fall back to status-based message
  }

  if (res.status === 503) return 'Database unavailable. Ensure MongoDB is running.';
  if (res.status >= 500) return 'Server error. Check that the backend and MongoDB are configured and running.';
  return fallback;
}
