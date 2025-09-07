import { QueryClient, QueryFunction } from "@tanstack/react-query";
import { getAuthHeaders } from './auth';

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  try {
    const authHeaders = await getAuthHeaders();
    
    const res = await fetch(url, {
      method,
      headers: {
        ...authHeaders,
        ...(data ? { "Content-Type": "application/json" } : {}),
      },
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });

    if (res.status === 401) {
      window.location.href = '/auth';
      throw new Error('Unauthorized');
    }

    await throwIfResNotOk(res);
    return res;
  } catch (error) {
    if (error instanceof Error && error.message === 'No active session') {
      window.location.href = '/auth';
    }
    throw error;
  }
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    try {
      const authHeaders = await getAuthHeaders();
      
      const res = await fetch(queryKey.join("/") as string, {
        credentials: "include",
        headers: authHeaders
      });

      if (res.status === 401) {
        if (unauthorizedBehavior === "returnNull") {
          return null;
        }
        window.location.href = '/auth';
        throw new Error('Unauthorized');
      }

      await throwIfResNotOk(res);
      return await res.json();
    } catch (error) {
      if (error instanceof Error && error.message === 'No active session') {
        if (unauthorizedBehavior === "returnNull") {
          return null;
        }
        window.location.href = '/auth';
      }
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
