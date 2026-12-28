import { IsString, Length } from 'class-validator';
import { Trim } from '../../common/decorators/transform.decorators.js';

export class PostDto {
  @Trim()
  @IsString()
  @Length(1, 2000)
  content: string;
}
