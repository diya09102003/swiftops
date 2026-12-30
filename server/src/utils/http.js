export const fail = (res, code, error) => res.status(code).json({ error });
