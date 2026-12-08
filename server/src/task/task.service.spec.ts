import { Model, Types } from 'mongoose';
import { NotFoundException } from '@nestjs/common';
import { Task } from './schemas/task.schema.js';
import { TaskService } from './task.service.js';

describe('TaskService', () => {
  const find = vi.fn();
  const create = vi.fn();
  const findOneAndUpdate = vi.fn();
  const service = new TaskService({
    find,
    create,
    findOneAndUpdate,
  } as unknown as Model<Task>);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('only lists tasks belonging to the authenticated user', async () => {
    const userId = new Types.ObjectId();
    const taskId = new Types.ObjectId();
    const createdAt = new Date();
    const tasks = [
      {
        _id: taskId,
        userId,
        text: 'Owned task',
        isCompleted: false,
        createdAt,
        updatedAt: createdAt,
      },
    ] as Task[];
    const exec = vi.fn().mockResolvedValue(tasks);
    const sort = vi.fn().mockReturnValue({ exec });
    find.mockReturnValue({ sort });

    await expect(service.findAll(userId.toString())).resolves.toEqual([
      {
        id: taskId.toString(),
        text: 'Owned task',
        isCompleted: false,
        createdAt,
        updatedAt: createdAt,
      },
    ]);
    expect(find).toHaveBeenCalledWith({ userId: userId.toString() });
  });

  it('sets the owner itself and ignores client-supplied completion and owner fields', async () => {
    const task = {
      _id: new Types.ObjectId(),
      text: 'Ship feature',
      isCompleted: false,
      userId: new Types.ObjectId('507f1f77bcf86cd799439011'),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Task;
    create.mockResolvedValue(task);

    await expect(
      service.create(
        {
          text: '  Ship feature  ',
          description: '  notes  ',
          isCompleted: true,
          userId: 'attacker-id',
        },
        '507f1f77bcf86cd799439011',
      ),
    ).resolves.toMatchObject({
      id: task._id.toString(),
      text: 'Ship feature',
      isCompleted: false,
    });
    expect(create).toHaveBeenCalledWith({
      text: 'Ship feature',
      description: 'notes',
      userId: '507f1f77bcf86cd799439011',
    });
  });

  it('updates completion only for a task owned by the authenticated user', async () => {
    const taskId = new Types.ObjectId();
    const ownerId = new Types.ObjectId().toString();
    const task = {
      _id: taskId,
      text: 'Complete task',
      isCompleted: true,
      userId: new Types.ObjectId(ownerId),
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Task;
    const exec = vi.fn().mockResolvedValue(task);
    findOneAndUpdate.mockReturnValue({ exec });

    await expect(
      service.updateCompletion(
        taskId.toString(),
        { isCompleted: true },
        ownerId,
      ),
    ).resolves.toMatchObject({ id: taskId.toString(), isCompleted: true });
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: taskId.toString(), userId: ownerId },
      { $set: { isCompleted: true } },
      { new: true, runValidators: true },
    );
  });

  it('does not disclose or update a task owned by another user', async () => {
    const exec = vi.fn().mockResolvedValue(null);
    findOneAndUpdate.mockReturnValue({ exec });

    await expect(
      service.updateCompletion(
        new Types.ObjectId().toString(),
        { isCompleted: true },
        new Types.ObjectId().toString(),
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
