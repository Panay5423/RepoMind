import type { PublicUser } from '../../shared/types.ts';

const DEMO_EMAIL = 'engineer@repomind.dev';
const DEMO_NAME = 'Alex Rivera';

export function getAccountDisplayName(user: PublicUser | null | undefined): string {
  if (!user) return '';
  if (
    user.email.toLowerCase() === DEMO_EMAIL &&
    user.name === DEMO_NAME &&
    user.githubConnected &&
    user.githubUsername
  ) {
    return user.githubUsername;
  }
  return user.name;
}

export function getAccountDisplayEmail(user: PublicUser | null | undefined): string {
  if (!user) return '';
  if (user.email.toLowerCase() === DEMO_EMAIL && user.githubConnected) return 'GitHub account';
  return user.email;
}
