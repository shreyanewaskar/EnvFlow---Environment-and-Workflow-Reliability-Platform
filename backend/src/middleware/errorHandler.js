export function errorHandler(error, request, response, next) {
  let statusCode = error.statusCode || 500
  let code = error.code || 'INTERNAL_SERVER_ERROR'
  let message = statusCode >= 500 ? 'An unexpected error occurred.' : error.message

  if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400
    code = 'VALIDATION_ERROR'
    message = 'Request data is invalid.'
  } else if (error.code === 11000) {
    statusCode = 409
    code = 'DUPLICATE_RESOURCE'
    message = 'A resource with those unique values already exists.'
  } else if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    code = error.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'INVALID_UPLOAD'
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Configuration file exceeds the 1 MB limit.' : 'Configuration upload is invalid.'
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'Request body must contain valid JSON.'
  }

  response.status(statusCode).json({
    error: { code, message },
  })
}