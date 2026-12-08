import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Task } from '../task/schemas/task.schema.js';
import { TaskView, toTaskView } from '../task/task.service.js';
import { User, UserRole } from '../user/schemas/user.schema.js';

export interface AdminUserView {
  id: string;
  email: string;
  name?: string;
  role: UserRole;
  tasks: TaskView[];
}

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(Task.name)
    private readonly taskModel: Model<Task>,
  ) {}

  async getUsersWithTasks(): Promise<AdminUserView[]> {
    const [users, tasks] = await Promise.all([
      this.userModel
        .find()
        .select('email name role')
        .sort({ createdAt: 1 })
        .exec(),
      this.taskModel.find().sort({ createdAt: -1 }).exec(),
    ]);

    const tasksByUser = new Map<string, Task[]>();
    for (const task of tasks) {
      const ownerId = task.userId.toString();
      const userTasks = tasksByUser.get(ownerId) ?? [];
      userTasks.push(task);
      tasksByUser.set(ownerId, userTasks);
    }

    return users.map((user) => ({
      id: user._id.toString(),
      email: user.email,
      ...(user.name ? { name: user.name } : {}),
      role: user.role,
      tasks: (tasksByUser.get(user._id.toString()) ?? []).map(toTaskView),
    }));
  }
}
