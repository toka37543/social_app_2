import { IsString, Length } from 'class-validator';
import { Trim } from '../../common/decorators/transform.decorators.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

export class SearchUsersDto extends PaginationDto {
  @Trim()
  @IsString()
  @Length(1, 50)
  q: string;
}
