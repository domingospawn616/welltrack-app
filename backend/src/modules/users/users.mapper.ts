import type { User } from '../../generated/prisma/client.js';

/** Lists the fields the client may see, so the password hash can never slip into a response. */
export const toPublicUser = (user: User) => ({
  id: user.id,
  email: user.email,
  displayName: user.displayName,
  timezone: user.timezone,
  createdAt: user.createdAt,
});
