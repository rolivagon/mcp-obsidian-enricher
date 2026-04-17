/**
 * Fixtures para usuarios de Slack
 * Basado en la estructura real de la API de Slack
 */

export interface SlackUserFixture {
  id: string;
  team_id?: string;
  name: string;
  deleted: boolean;
  color?: string;
  real_name?: string;
  tz?: string;
  tz_label?: string;
  tz_offset?: number;
  profile: {
    avatar_hash?: string;
    status_text?: string;
    status_emoji?: string;
    real_name?: string;
    display_name?: string;
    real_name_normalized?: string;
    display_name_normalized?: string;
    email?: string;
    image_24?: string;
    image_32?: string;
    image_48?: string;
    image_72?: string;
    image_192?: string;
    image_512?: string;
    team?: string;
  };
  is_admin?: boolean;
  is_owner?: boolean;
  is_primary_owner?: boolean;
  is_restricted?: boolean;
  is_ultra_restricted?: boolean;
  is_bot?: boolean;
  is_app_user?: boolean;
  updated?: number;
  has_2fa?: boolean;
}

export interface SlackTeamFixture {
  id: string;
  name: string;
  domain: string;
  email_domain?: string;
  icon?: {
    image_34?: string;
    image_44?: string;
    image_68?: string;
    image_88?: string;
    image_102?: string;
    image_132?: string;
    image_230?: string;
    image_default?: boolean;
  };
}

export const mockAuthenticatedUser: SlackUserFixture = {
  id: 'U1234567890',
  team_id: 'T1234567890',
  name: 'johndoe',
  deleted: false,
  color: '9f69e7',
  real_name: 'John Doe',
  tz: 'America/New_York',
  tz_label: 'Eastern Daylight Time',
  tz_offset: -14400,
  profile: {
    avatar_hash: 'abc123def456',
    status_text: 'En reunion',
    status_emoji: ':calendar:',
    real_name: 'John Doe',
    display_name: 'John',
    real_name_normalized: 'John Doe',
    display_name_normalized: 'John',
    email: 'john.doe@example.com',
    image_24: 'https://example.com/avatar24.jpg',
    image_32: 'https://example.com/avatar32.jpg',
    image_48: 'https://example.com/avatar48.jpg',
    image_72: 'https://example.com/avatar72.jpg',
    image_192: 'https://example.com/avatar192.jpg',
    image_512: 'https://example.com/avatar512.jpg',
    team: 'T1234567890',
  },
  is_admin: true,
  is_owner: true,
  is_primary_owner: false,
  is_restricted: false,
  is_ultra_restricted: false,
  is_bot: false,
  is_app_user: false,
  updated: 1609459200,
  has_2fa: true,
};

export const mockOtherUser: SlackUserFixture = {
  id: 'U0987654321',
  team_id: 'T1234567890',
  name: 'janedoe',
  deleted: false,
  color: 'e73969',
  real_name: 'Jane Doe',
  tz: 'America/Los_Angeles',
  tz_label: 'Pacific Daylight Time',
  tz_offset: -25200,
  profile: {
    avatar_hash: 'def456abc123',
    status_text: 'Trabajando desde casa',
    status_emoji: ':house:',
    real_name: 'Jane Doe',
    display_name: 'Jane',
    real_name_normalized: 'Jane Doe',
    display_name_normalized: 'Jane',
    email: 'jane.doe@example.com',
    image_24: 'https://example.com/jane24.jpg',
    image_32: 'https://example.com/jane32.jpg',
    image_48: 'https://example.com/jane48.jpg',
    image_72: 'https://example.com/jane72.jpg',
    image_192: 'https://example.com/jane192.jpg',
    image_512: 'https://example.com/jane512.jpg',
    team: 'T1234567890',
  },
  is_admin: false,
  is_owner: false,
  is_primary_owner: false,
  is_restricted: false,
  is_ultra_restricted: false,
  is_bot: false,
  is_app_user: false,
  updated: 1609459200,
  has_2fa: true,
};

export const mockBotUser: SlackUserFixture = {
  id: 'B0987654321',
  team_id: 'T1234567890',
  name: 'deployment-bot',
  deleted: false,
  color: '757575',
  real_name: 'Deployment Bot',
  tz: 'America/New_York',
  tz_label: 'Eastern Daylight Time',
  tz_offset: -14400,
  profile: {
    avatar_hash: 'bot123bot456',
    status_text: '',
    status_emoji: '',
    real_name: 'Deployment Bot',
    display_name: 'DeployBot',
    real_name_normalized: 'Deployment Bot',
    display_name_normalized: 'DeployBot',
    image_24: 'https://example.com/bot24.jpg',
    image_32: 'https://example.com/bot32.jpg',
    image_48: 'https://example.com/bot48.jpg',
    image_72: 'https://example.com/bot72.jpg',
    image_192: 'https://example.com/bot192.jpg',
    image_512: 'https://example.com/bot512.jpg',
    team: 'T1234567890',
  },
  is_admin: false,
  is_owner: false,
  is_primary_owner: false,
  is_restricted: false,
  is_ultra_restricted: false,
  is_bot: true,
  is_app_user: false,
  updated: 1609459200,
  has_2fa: false,
};

export const mockDeletedUser: SlackUserFixture = {
  id: 'U1122334455',
  team_id: 'T1234567890',
  name: 'formeruser',
  deleted: true,
  color: 'a3a3a3',
  real_name: 'Former User',
  profile: {
    avatar_hash: 'deleted123',
    real_name: 'Former User',
    display_name: 'Former',
    real_name_normalized: 'Former User',
    display_name_normalized: 'Former',
    team: 'T1234567890',
  },
  is_admin: false,
  is_owner: false,
  is_primary_owner: false,
  is_restricted: false,
  is_ultra_restricted: false,
  is_bot: false,
  is_app_user: false,
  updated: 1609459200,
};

export const mockGuestUser: SlackUserFixture = {
  id: 'U9999999999',
  team_id: 'T1234567890',
  name: 'externalguest',
  deleted: false,
  color: '4a4a4a',
  real_name: 'External Guest',
  tz: 'UTC',
  tz_label: 'UTC',
  tz_offset: 0,
  profile: {
    avatar_hash: 'guest123',
    status_text: 'Consultor externo',
    status_emoji: ':briefcase:',
    real_name: 'External Guest',
    display_name: 'Guest',
    real_name_normalized: 'External Guest',
    display_name_normalized: 'Guest',
    email: 'guest@external-company.com',
    image_24: 'https://example.com/guest24.jpg',
    image_32: 'https://example.com/guest32.jpg',
    image_48: 'https://example.com/guest48.jpg',
    image_72: 'https://example.com/guest72.jpg',
    image_192: 'https://example.com/guest192.jpg',
    image_512: 'https://example.com/guest512.jpg',
    team: 'T1234567890',
  },
  is_admin: false,
  is_owner: false,
  is_primary_owner: false,
  is_restricted: true,
  is_ultra_restricted: true,
  is_bot: false,
  is_app_user: false,
  updated: 1609459200,
  has_2fa: false,
};

export const mockTeam: SlackTeamFixture = {
  id: 'T1234567890',
  name: 'Example Company',
  domain: 'example-company',
  email_domain: 'example.com',
  icon: {
    image_34: 'https://example.com/team34.jpg',
    image_44: 'https://example.com/team44.jpg',
    image_68: 'https://example.com/team68.jpg',
    image_88: 'https://example.com/team88.jpg',
    image_102: 'https://example.com/team102.jpg',
    image_132: 'https://example.com/team132.jpg',
    image_230: 'https://example.com/team230.jpg',
    image_default: false,
  },
};

export const mockUsersList: SlackUserFixture[] = [
  mockAuthenticatedUser,
  mockOtherUser,
  mockBotUser,
  mockDeletedUser,
  mockGuestUser,
  {
    id: 'U5555555555',
    team_id: 'T1234567890',
    name: 'developer1',
    deleted: false,
    color: '3c989f',
    real_name: 'Developer One',
    profile: {
      avatar_hash: 'dev123',
      real_name: 'Developer One',
      display_name: 'Dev1',
      email: 'dev1@example.com',
      team: 'T1234567890',
    },
    is_bot: false,
  },
  {
    id: 'U6666666666',
    team_id: 'T1234567890',
    name: 'developer2',
    deleted: false,
    color: '3c989f',
    real_name: 'Developer Two',
    profile: {
      avatar_hash: 'dev456',
      real_name: 'Developer Two',
      display_name: 'Dev2',
      email: 'dev2@example.com',
      team: 'T1234567890',
    },
    is_bot: false,
  },
];

export const createMockUser = (overrides: Partial<SlackUserFixture> = {}): SlackUserFixture => ({
  id: 'U' + Math.random().toString(36).substr(2, 10).toUpperCase(),
  team_id: 'T1234567890',
  name: `user${Math.floor(Math.random() * 1000)}`,
  deleted: false,
  profile: {
    real_name: 'Test User',
    display_name: 'testuser',
    email: 'test@example.com',
    team: 'T1234567890',
  },
  is_bot: false,
  is_admin: false,
  is_owner: false,
  ...overrides,
});
