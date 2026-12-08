import { Model, Types } from 'mongoose';
import { Task } from '../task/schemas/task.schema.js';
import { User } from '../user/schemas/user.schema.js';
import { AdminService } from './admin.service.js';

describe('AdminService', () => {
  it('returns each user with only their tasks and no password hashes', async () => {
    const firstUserId = new Types.ObjectId();
    const secondUserId = new Types.ObjectId();
    const createdAt = new Date();
    const users = [
      {
        _id: firstUserId,
        email: 'admin@example.com',
        role: 'admin',
        passwordHash: 'secret-hash',
      },
      {
        _id: secondUserId,
        email: 'user@example.com',
        name: 'User',
        role: 'user',
        passwordHash: 'another-secret-hash',
      },
    ] as User[];
    const tasks = [
      {
        _id: new Types.ObjectId(),
        userId: firstUserId,
        text: 'Admin task',
        isCompleted: false,
        createdAt,
        updatedAt: createdAt,
      },
    ] as Task[];

    const userExec = vi.fn().mockResolvedValue(users);
    const userSort = vi.fn().mockReturnValue({ exec: userExec });
    const userSelect = vi.fn().mockReturnValue({ sort: userSort });
    const userFind = vi.fn().mockReturnValue({ select: userSelect });
    const taskExec = vi.fn().mockResolvedValue(tasks);
    const taskSort = vi.fn().mockReturnValue({ exec: taskExec });
    const taskFind = vi.fn().mockReturnValue({ sort: taskSort });
    const service = new AdminService(
      { find: userFind } as unknown as Model<User>,
      { find: taskFind } as unknown as Model<Task>,
    );

    await expect(service.getUsersWithTasks()).resolves.toEqual([
      {
        id: firstUserId.toString(),
        email: 'admin@example.com',
        role: 'admin',
        tasks: [
          {
            id: tasks[0]._id.toString(),
            text: 'Admin task',
            isCompleted: false,
            createdAt,
            updatedAt: createdAt,
          },
        ],
      },
      {
        id: secondUserId.toString(),
        email: 'user@example.com',
        name: 'User',
        role: 'user',
        tasks: [],
      },
    ]);
  });
});
