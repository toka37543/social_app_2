import { IsString, Length } from 'class-validator';
import { Trim } from '../../common/decorators/transform.decorators.js';

export class CommentDto {
  @Trim()
  @IsString()
  @Length(1, 500)
  content: string;
}
