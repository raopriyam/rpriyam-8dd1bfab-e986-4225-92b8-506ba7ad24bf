import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TaskStatus } from '../../common/enums';

export class CreateTaskDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(TaskStatus)
  status!: TaskStatus;

  @IsString()
  category!: string;
}
