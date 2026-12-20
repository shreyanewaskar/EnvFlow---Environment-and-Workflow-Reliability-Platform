export function getPagination(query) {
  const page = Number(query.page || 1)
  const limit = Number(query.limit || 20)
  return { page, limit, skip: (page - 1) * limit }
}

export function paginationResult(page, limit, total) {
  return { page, limit, total, pages: Math.ceil(total / limit) }
}