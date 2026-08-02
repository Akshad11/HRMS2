import { ValidationPipe, BadRequestException } from '@nestjs/common';

export const createGlobalValidationPipe = () => {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    exceptionFactory: (errors) => {
      const formattedErrors = errors.map((err) => ({
        field: err.property,
        errors: Object.values(err.constraints || {}),
      }));
      return new BadRequestException({
        message: 'Validation failed',
        errors: formattedErrors,
      });
    },
  });
};
export class GlobalValidationPipe extends ValidationPipe {}
