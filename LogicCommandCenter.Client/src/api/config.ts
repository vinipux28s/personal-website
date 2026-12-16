// API configuration and base URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5236';

const CHAT_BASE_URL = import.meta.env.VITE_SAME_ORIGIN_CHAT === 'true' ? '' : API_BASE_URL;

export const apiConfig = {
  baseUrl: API_BASE_URL,
  endpoints: {
    systemStatus: `${API_BASE_URL}/api/systemstatus`,
    gtdMetrics: `${API_BASE_URL}/api/systemstatus/gtd`,
    gymStatus: `${API_BASE_URL}/api/systemstatus/gym`,
    health: `${API_BASE_URL}/api/systemstatus/health`,
    syncTrigger: `${API_BASE_URL}/api/sync/trigger`,
    syncStatus: `${API_BASE_URL}/api/sync/status`,
    assistantChatStream: `${CHAT_BASE_URL}/api/assistant/chat/stream`,
    assistantChatStreamWithFiles: `${CHAT_BASE_URL}/api/assistant/chat/stream-with-files`,
  },
  signalR: {
    logicHub: `${API_BASE_URL}/hubs/logic`,
    systemHealthHub: `${API_BASE_URL}/hubs/systemhealth`,
  },
};

// Generic fetch wrapper with error handling
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}
