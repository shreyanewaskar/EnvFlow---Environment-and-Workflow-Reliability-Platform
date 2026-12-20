export function notFoundHandler(request, response, next) {
  const error = new Error('The requested route does not exist.')
  error.statusCode = 404
  error.code = 'ROUTE_NOT_FOUND'
  next(error)
}