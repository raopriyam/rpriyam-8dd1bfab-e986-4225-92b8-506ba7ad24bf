import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  Inject,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { RoleName } from '../common/enums';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ListTasksQuery } from './dto/list-tasks.query';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('tasks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TasksController {
  constructor(
    @Inject(TasksService) private readonly tasksService: TasksService,
  ) {}

  @Post()
  @Roles(RoleName.Owner, RoleName.Admin)
  create(
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: { sub: string; organizationId: string; roleName: RoleName },
  ) {
    return this.tasksService.createTask(dto, user);
  }

  @Get()
  list(
    @Query() query: ListTasksQuery,
    @CurrentUser() user: { sub: string; organizationId: string; roleName: RoleName },
  ) {
    return this.tasksService.listTasks(query, user);
  }

  @Get(':id')
  get(
    @Param('id') id: string,
    @CurrentUser() user: { sub: string; organizationId: string; roleName: RoleName },
  ) {
    return this.tasksService.getTaskById(id, user);
  }

  @Put(':id')
  @Roles(RoleName.Owner, RoleName.Admin)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: { sub: string; organizationId: string; roleName: RoleName },
  ) {
    return this.tasksService.updateTask(id, dto, user);
  }

  @Delete(':id')
  @Roles(RoleName.Owner, RoleName.Admin)
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: { sub: string; organizationId: string; roleName: RoleName },
  ) {
    await this.tasksService.deleteTask(id, user);
    return { success: true };
  }
}
