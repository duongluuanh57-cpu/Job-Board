// API Response Types following API Design patterns

export interface ApiResponse<T> {
  data: T;
  meta?: PaginationMeta;
  links?: PaginationLinks;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: FieldError[];
  };
}

export interface FieldError {
  field: string;
  message: string;
  code: string;
}

// Pagination - Cursor-based (scalable for large datasets)
export interface PaginationMeta {
  has_next: boolean;
  has_prev: boolean;
  next_cursor?: string;
  prev_cursor?: string;
  total?: number;
}

export interface PaginationLinks {
  self: string;
  next?: string;
  prev?: string;
}

// Query parameters
export interface PaginationQuery {
  cursor?: string;
  limit?: number;
}

export interface FilterQuery {
  [key: string]: string | number | boolean | undefined;
}

export interface SortQuery {
  sort?: string; // e.g., "-created_at,name"
}

export type QueryParams = PaginationQuery & FilterQuery & SortQuery;

import type { FastifyRequest, FastifyReply, RouteGenericInterface } from 'fastify';

/**
 * Generic route handler type to strictly type fastify request and response.
 */
export interface RouteHandler<TParams = unknown, TQuery = unknown, TBody = unknown, TResponse = unknown> {
  (
    request: FastifyRequest<RouteGenericInterface & {
      Params?: TParams;
      Querystring?: TQuery;
      Body?: TBody;
    }>,
    reply: FastifyReply
  ): Promise<TResponse | void>;
}

/**
 * Conditional type for API responses.
 * Helps discriminate between success responses with 'data' and error responses.
 */
export type APIResponse<T> = T extends { error: unknown }
  ? { error: T['error']; code?: string; message?: string }
  : { data: T; meta?: PaginationMeta; links?: PaginationLinks };

/**
 * Paginated API Response conditional type.
 */
export type PaginatedAPIResponse<T> = APIResponse<T[]> & {
  meta: {
    has_next: boolean;
    has_prev: boolean;
    next_cursor?: string;
    prev_cursor?: string;
  };
};
