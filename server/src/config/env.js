if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) throw new Error('Set JWT_SECRET in production');
export const SECRET = process.env.JWT_SECRET || crypto.randomUUID();
export const PORT = process.env.PORT || 4000;
