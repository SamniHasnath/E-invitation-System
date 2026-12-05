import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Prisma } from '@prisma/client';
import { Response } from 'express';
import { ErrorCode } from '../errors';

interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  errors?: Record<string, string[]>;
}

const DEFAULT_CODES: Record<number, ErrorCode> = {
  400: ErrorCode.VALIDATION_FAILED,
  401: ErrorCode.UNAUTHENTICATED,
  403: ErrorCode.FORBIDDEN,
  404: ErrorCode.NOT_FOUND,
  409: ErrorCode.CONFLICT,
  429: ErrorCode.RATE_LIMITED,
};

/**
 * Normalises every error into { statusCode, code, message, errors? }.
 * Unexpected errors are logged server-side and returned as a generic 500 —
 * stack traces and DB details never reach the client.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorBody {
    if (exception instanceof ThrottlerException) {
      return { statusCode: 429, code: ErrorCode.RATE_LIMITED, message: 'Too many attempts. Please wait a moment and try again.' };
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const r = exception.getResponse();
      const obj = (typeof r === 'object' && r !== null ? r : { message: r }) as Record<string, unknown>;
      const rawMessage = obj.message;
      return {
        statusCode,
        code: (obj.code as string) ?? DEFAULT_CODES[statusCode] ?? 'ERROR',
        message: Array.isArray(rawMessage) ? rawMessage.join(', ') : String(rawMessage ?? exception.message),
        ...(obj.errors ? { errors: obj.errors as Record<string, string[]> } : {}),
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError && exception.code === 'P2002') {
      return { statusCode: 409, code: ErrorCode.CONFLICT, message: 'A record with these details already exists.' };
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, code: ErrorCode.INTERNAL_ERROR, message: 'Something went wrong. Please try again.' };
  }
}
