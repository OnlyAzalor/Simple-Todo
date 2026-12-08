import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';
import { TaskService, TaskView } from './task.service.js';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Get()
  async getAllTasks(@Req() request: AuthenticatedRequest): Promise<TaskView[]> {
    return this.taskService.findAll(request.user.userId);
  }

  @Post()
  async createTask(
    @Body() input: unknown,
    @Req() request: AuthenticatedRequest,
  ): Promise<TaskView> {
    return this.taskService.create(input, request.user.userId);
  }

  @Patch(':id')
  async updateTask(
    @Param('id') taskId: string,
    @Body() input: unknown,
    @Req() request: AuthenticatedRequest,
  ): Promise<TaskView> {
    return this.taskService.updateCompletion(
      taskId,
      input,
      request.user.userId,
    );
  }
}
