export type UserRole = 'Voter' | 'Auditor' | 'Admin';

export interface Session {
  token: string;
  sub: string;
  role: UserRole;
  electionId?: string;
}
