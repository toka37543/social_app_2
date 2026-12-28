import { ArgumentsHost, Catch, ConflictException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { mongo } from 'mongoose';

// two requests can pass the "already exists" check together,
// then the unique index refuses the second one
@Catch(mongo.MongoServerError)
export class MongoExceptionFilter extends BaseExceptionFilter {
  catch(exception: mongo.MongoServerError, host: ArgumentsHost) {
    const error =
      exception.code === 11000
        ? new ConflictException('This value already exists')
        : exception;
    super.catch(error, host);
  }
}
