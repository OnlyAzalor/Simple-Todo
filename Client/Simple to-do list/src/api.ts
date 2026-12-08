export interface TodoUser {
  id: string;
  email: string;
  name?: string;
  role: "user" | "admin";
}

export interface AuthResponse {
  accessToken: string;
  user: TodoUser;
}

export interface TaskItem {
  id: string;
  text: string;
  description?: string;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser extends TodoUser {
  tasks: TaskItem[];
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  token?: string;
  body?: unknown;
}

const apiBaseUrl = (
  import.meta.env.VITE_API_URL ?? "http://localhost:3000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers();
  if (options.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (options.token) {
    headers.set("Authorization", `Bearer ${options.token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? "GET",
      headers,
      ...(options.body !== undefined
        ? { body: JSON.stringify(options.body) }
        : {}),
    });
  } catch {
    throw new ApiError(
      "Could not reach the API. Check that the backend is running.",
      0,
    );
  }

  const payload: unknown = await response.json();
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload
    ) {
      const apiMessage = payload.message;
      if (typeof apiMessage === "string") {
        message = apiMessage;
      } else if (
        Array.isArray(apiMessage) &&
        apiMessage.every((item) => typeof item === "string")
      ) {
        message = apiMessage.join(", ");
      }
    }

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export function registerUser(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<AuthResponse> {
  return request("/users/register", { method: "POST", body: input });
}

export function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return request("/users/login", { method: "POST", body: input });
}

export function getTasks(token: string): Promise<TaskItem[]> {
  return request("/tasks", { token });
}

export function createTask(token: string, text: string): Promise<TaskItem> {
  return request("/tasks", {
    method: "POST",
    token,
    body: { text },
  });
}

export function updateTaskCompletion(
  token: string,
  taskId: string,
  isCompleted: boolean,
): Promise<TaskItem> {
  return request(`/tasks/${encodeURIComponent(taskId)}`, {
    method: "PATCH",
    token,
    body: { isCompleted },
  });
}

export function getAdminUsers(token: string): Promise<AdminUser[]> {
  return request("/admin/users", { token });
}
