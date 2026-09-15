export const now = () => new Date().toISOString()
export const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString()
export const id = () => crypto.randomUUID()
