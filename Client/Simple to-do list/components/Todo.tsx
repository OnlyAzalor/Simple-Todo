import { useEffect, useState, type SubmitEvent } from "react";
import {
  ApiError,
  createTask,
  getTasks,
  updateTaskCompletion,
  type TaskItem,
  type TodoUser,
} from "../src/api.ts";

interface TodoProps {
  token: string;
  user: TodoUser;
  onSessionExpired: () => void;
}

const Todo = ({ token, user, onSessionExpired }: TodoProps) => {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [newTask, setNewTask] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    void getTasks(token)
      .then((result) => {
        if (isCurrent) {
          setTasks(result);
          setError("");
          setLoadFailed(false);
        }
      })
      .catch((requestError: unknown) => {
        if (!isCurrent) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          onSessionExpired();
          return;
        }
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load your tasks.",
        );
        setLoadFailed(true);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [onSessionExpired, reloadCount, token]);

  const handleRequestError = (requestError: unknown) => {
    if (requestError instanceof ApiError && requestError.status === 401) {
      onSessionExpired();
      return;
    }
    setError(
      requestError instanceof Error
        ? requestError.message
        : "Something went wrong. Please try again.",
    );
  };

  const addTask = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = newTask.trim();
    if (!text) return;

    setError("");
    setIsSaving(true);
    try {
      const task = await createTask(token, text);
      setTasks((currentTasks) => [...currentTasks, task]);
      setNewTask("");
    } catch (requestError: unknown) {
      handleRequestError(requestError);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleTask = async (task: TaskItem) => {
    setError("");
    setPendingTaskId(task.id);
    try {
      const updatedTask = await updateTaskCompletion(
        token,
        task.id,
        !task.isCompleted,
      );
      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          currentTask.id === updatedTask.id ? updatedTask : currentTask,
        ),
      );
    } catch (requestError: unknown) {
      handleRequestError(requestError);
    } finally {
      setPendingTaskId(null);
    }
  };

  return (
    <main id="tasks">
      <p className="auth-eyebrow">YOUR PERSONAL SPACE</p>
      <h1>{user.name ? `${user.name}'s tasks` : "Your to-do list"}</h1>
      <p className="task-summary">
        {tasks.filter((task) => !task.isCompleted).length} tasks left
      </p>
      <form onSubmit={addTask}>
        <input
          aria-label="New task"
          type="text"
          placeholder="Add a new task..."
          value={newTask}
          maxLength={200}
          onChange={(event) => setNewTask(event.target.value)}
        />
        <button disabled={isSaving} type="submit">
          {isSaving ? "Adding..." : "Add Task"}
        </button>
      </form>
      {error && (
        <div className="task-error" role="alert">
          <span>{error}</span>
          {loadFailed && (
            <button
              className="retry-button"
              onClick={() => {
                setError("");
                setLoadFailed(false);
                setIsLoading(true);
                setReloadCount((count) => count + 1);
              }}
              type="button"
            >
              Try again
            </button>
          )}
        </div>
      )}
      {isLoading ? (
        <p className="loading-message" role="status">
          Loading your tasks...
        </p>
      ) : loadFailed ? null : tasks.length === 0 ? (
        <p className="empty-message">No tasks yet. Add one to get started.</p>
      ) : (
        <ul aria-label="Your tasks">
          {tasks.map((task) => (
            <li
              className={task.isCompleted ? "is-completed" : ""}
              key={task.id}
            >
              <input
                aria-label={`Mark ${task.text} as ${
                  task.isCompleted ? "incomplete" : "complete"
                }`}
                checked={task.isCompleted}
                className="task-checkbox"
                disabled={pendingTaskId === task.id}
                onChange={() => void toggleTask(task)}
                type="checkbox"
              />
              <span className="task-text">{task.text}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default Todo;
