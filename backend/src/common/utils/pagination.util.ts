import { PaginationQueryDto, PaginationResultDto } from '../dto/pagination.dto';

export function getPaginationParams(query: PaginationQueryDto) {
  const skip = (query.page - 1) * query.limit;
  const take = query.limit;
  return { skip, take };
}

export function buildPaginationResult<T>(
  data: T[],
  total: number,
  query: PaginationQueryDto,
): PaginationResultDto<T> {
  const totalPages = Math.ceil(total / query.limit);
  return {
    data,
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: totalPages === 0 ? 1 : totalPages,
    },
  };
}
