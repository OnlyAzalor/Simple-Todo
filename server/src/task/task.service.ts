import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Task } from './schemas/task.schema.js';
import * as Mongoose from 'mongoose';

export interface TaskView {
  id: string;
  text: string;
  description?: string;
  isCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toTaskView(task: Task): TaskView {
  return {
    id: task._id.toString(),
    text: task.text,
    ...(task.description ? { description: task.description } : {}),
    isCompleted: task.isCompleted,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

@Injectable()
export class TaskService {
  constructor(
    @InjectModel(Task.name)
    private readonly taskModel: Mongoose.Model<Task>,
  ) {}

  async findAll(userId: string): Promise<TaskView[]> {
    const tasks = await this.taskModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .exec();
    return tasks.map(toTaskView);
  }

  async create(input: unknown, userId: string): Promise<TaskView> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('A task object is required');
    }

    const data = input as Record<string, unknown>;
    const text =
      typeof data.text === 'string'
        ? data.text.trim()
        : typeof data.title === 'string'
          ? data.title.trim()
          : '';
    const description =
      typeof data.description === 'string' ? data.description.trim() : '';

    if (!text || text.length > 200) {
      throw new BadRequestException(
        'Task text must be between 1 and 200 characters',
      );
    }
    if (
      data.description !== undefined &&
      (typeof data.description !== 'string' || description.length > 2000)
    ) {
      throw new BadRequestException(
        'Description must be at most 2000 characters',
      );
    }

    const task = await this.taskModel.create({
      text,
      ...(data.description !== undefined ? { description } : {}),
      userId,
    });
    return toTaskView(task);
  }

  async updateCompletion(
    taskId: string,
    input: unknown,
    userId: string,
  ): Promise<TaskView> {
    if (!Mongoose.Types.ObjectId.isValid(taskId)) {
      throw new BadRequestException('Task id is invalid');
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new BadRequestException('A task update object is required');
    }

    const data = input as Record<string, unknown>;
    if (typeof data.isCompleted !== 'boolean') {
      throw new BadRequestException('isCompleted must be a boolean');
    }

    const task = await this.taskModel
      .findOneAndUpdate(
        { _id: taskId, userId },
        { $set: { isCompleted: data.isCompleted } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return toTaskView(task);
  }
}
