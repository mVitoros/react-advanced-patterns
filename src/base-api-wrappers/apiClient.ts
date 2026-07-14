const BASE_URL = "https://jsonplaceholder.typicode.com";

type ApiClientOptions = Omit<RequestInit, "body"> & { body?: unknown };
type ApiOptions = Omit<RequestInit, "body">;

const apiClient = async <T>(
  endpoint: string,
  options: ApiClientOptions = {},
): Promise<T> => {
  const { body, headers, ...customConfig } = options;

  const defaultHeaders = {
    "Content-Type": "application/json",
  };

  const config: RequestInit = {
    method: customConfig.method || "GET",
    headers: {
      ...defaultHeaders,
      ...headers,
    },
    ...customConfig,
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}/${endpoint}`, config);

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type");

  if (contentType && contentType.includes("application/json")) {
    const data: T = await response.json();
    return data;
  }

  return undefined as T;
};

export const api = {
  get: <T>(endpoint: string, options?: ApiOptions): Promise<T> =>
    apiClient(endpoint, { ...options, method: "GET" }),
  post: <T>(
    endpoint: string,
    body?: unknown,
    options?: ApiOptions,
  ): Promise<T> => apiClient(endpoint, { ...options, method: "POST", body }),
  put: <T>(
    endpoint: string,
    body?: unknown,
    options?: ApiOptions,
  ): Promise<T> => apiClient(endpoint, { ...options, method: "PUT", body }),
  patch: <T>(
    endpoint: string,
    body?: unknown,
    options?: ApiOptions,
  ): Promise<T> => apiClient(endpoint, { ...options, method: "PATCH", body }),
  delete: <T>(endpoint: string, options?: ApiOptions): Promise<T> =>
    apiClient(endpoint, { ...options, method: "DELETE" }),
};
