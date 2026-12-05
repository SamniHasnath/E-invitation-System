import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/** Opt a route OUT of the global JwtAuthGuard. Everything else requires auth by default. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
