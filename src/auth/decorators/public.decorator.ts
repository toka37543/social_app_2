import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

// routes that don't need a token
export const Public = () => SetMetadata(IS_PUBLIC, true);
