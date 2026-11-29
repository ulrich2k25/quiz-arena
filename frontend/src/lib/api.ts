import { getApiUrl } from './config';
import type {
  CreateRoomInput,
  CreateRoomResponse,
  JoinRoomInput,
  JoinRoomResponse,
  RoomDetails,
} from './types';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    cache: 'no-store',
  });

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data === 'object' &&
      data !== null &&
      'message' in data
        ? String(data.message)
        : 'Une erreur est survenue';

    throw new ApiError(message, response.status);
  }

  return data as T;
}


export interface AvailableCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  color: string | null;
  availability: {
    EASY: number;
    MEDIUM: number;
    HARD: number;
    MIXED: number;
  };
}

export const api = {
  getCategories(language: string) {
    return request<AvailableCategory[]>(
      `/rooms/categories?language=${encodeURIComponent(language)}`,
    );
  },

  createRoom(
    input: CreateRoomInput & {
      categoryIds?: string[];
    },
  ) {
    return request<CreateRoomResponse>('/rooms', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  joinRoom(input: JoinRoomInput) {
    return request<JoinRoomResponse>('/rooms/join', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  getRoom(code: string) {
    return request<RoomDetails>(
      `/rooms/${encodeURIComponent(code.trim().toUpperCase())}`,
    );
  },
};
