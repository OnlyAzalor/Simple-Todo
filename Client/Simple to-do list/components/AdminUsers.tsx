import { useEffect, useState } from "react";
import { ApiError, getAdminUsers, type AdminUser } from "../src/api.ts";

interface AdminUsersProps {
  token: string;
  onSessionExpired: () => void;
}

const AdminUsers = ({ token, onSessionExpired }: AdminUsersProps) => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;
    void getAdminUsers(token)
      .then((result) => {
        if (isCurrent) {
          setUsers(result);
          setError("");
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
            : "Unable to load users.",
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [onSessionExpired, token]);

  return (
    <main id="admin-panel" aria-labelledby="admin-heading">
      <p className="auth-eyebrow">ADMINISTRATION</p>
      <h1 id="admin-heading">Users and task lists</h1>
      <p className="auth-description">
        View every account and the tasks saved to it.
      </p>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {isLoading ? (
        <p className="loading-message" role="status">
          Loading users...
        </p>
      ) : users.length === 0 ? (
        <p className="empty-message">No users have registered yet.</p>
      ) : (
        <ul className="admin-user-list">
          {users.map((user) => (
            <li className="admin-user-card" key={user.id}>
              <div className="admin-user-heading">
                <div>
                  <h2>{user.name || user.email}</h2>
                  {user.name && <p>{user.email}</p>}
                </div>
                <span className={`role-badge role-${user.role}`}>
                  {user.role}
                </span>
              </div>
              {user.tasks.length === 0 ? (
                <p className="admin-no-tasks">No tasks yet.</p>
              ) : (
                <ul className="admin-task-list">
                  {user.tasks.map((task) => (
                    <li
                      className={task.isCompleted ? "is-completed" : ""}
                      key={task.id}
                    >
                      <span>{task.text}</span>
                      <span className="task-status">
                        {task.isCompleted ? "Complete" : "Open"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default AdminUsers;
