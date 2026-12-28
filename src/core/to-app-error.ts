import AppError from '@/core/app-error';

const toAppError = (caughtError: unknown): AppError => {
  if (!(caughtError instanceof AppError)) throw caughtError;
  return caughtError;
};

export default toAppError;
