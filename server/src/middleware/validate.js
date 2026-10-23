function formatIssues(error) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }))
}

export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
      return res
        .status(400)
        .json({ error: 'Validation failed', details: formatIssues(result.error) })
    }

    req.body = result.data // cleaned data, unknown fields removed
    next()
  }
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query)

    if (!result.success) {
      return res
        .status(400)
        .json({ error: 'Validation failed', details: formatIssues(result.error) })
    }

    // Stored separately because req.query is read-only in newer Express versions
    req.validatedQuery = result.data
    next()
  }
}