/**
 * Fixtures para canales de Slack
 * Basado en la estructura real de la API de Slack
 */

export interface SlackChannelFixture {
  id: string;
  name: string;
  name_normalized?: string;
  is_channel: boolean;
  is_group: boolean;
  is_im: boolean;
  is_mpim: boolean;
  is_private: boolean;
  is_archived: boolean;
  is_general?: boolean;
  created: number;
  creator: string;
  members?: string[];
  topic?: {
    value: string;
    creator: string;
    last_set: number;
  };
  purpose?: {
    value: string;
    creator: string;
    last_set: number;
  };
  num_members?: number;
  unread_count?: number;
  unread_count_display?: number;
  latest?: {
    type: string;
    user: string;
    text: string;
    ts: string;
  };
}

export const mockUserId = 'U1234567890';

export const createMockChannel = (
  overrides: Partial<SlackChannelFixture> = {}
): SlackChannelFixture => ({
  id: 'C' + Math.random().toString(36).substr(2, 10).toUpperCase(),
  name: 'canal-general',
  name_normalized: 'canal-general',
  is_channel: true,
  is_group: false,
  is_im: false,
  is_mpim: false,
  is_private: false,
  is_archived: false,
  created: Date.now() / 1000 - 86400 * 30,
  creator: mockUserId,
  members: [mockUserId, 'U0987654321', 'U1122334455'],
  topic: {
    value: 'Canal para discusiones generales',
    creator: mockUserId,
    last_set: Date.now() / 1000 - 86400,
  },
  purpose: {
    value: 'Espacio para comunicacion del equipo',
    creator: mockUserId,
    last_set: Date.now() / 1000 - 86400 * 30,
  },
  num_members: 25,
  ...overrides,
});

export const mockPublicChannel: SlackChannelFixture = {
  id: 'C1234567890',
  name: 'general',
  name_normalized: 'general',
  is_channel: true,
  is_group: false,
  is_im: false,
  is_mpim: false,
  is_private: false,
  is_archived: false,
  is_general: true,
  created: 1609459200,
  creator: 'U0987654321',
  members: ['U1234567890', 'U0987654321', 'U1122334455', 'U5555555555'],
  topic: {
    value: 'Anuncios y discusiones del equipo',
    creator: 'U0987654321',
    last_set: 1704067200,
  },
  purpose: {
    value: 'Canal general para toda la empresa',
    creator: 'U0987654321',
    last_set: 1609459200,
  },
  num_members: 150,
  unread_count: 12,
  unread_count_display: 10,
  latest: {
    type: 'message',
    user: 'U5555555555',
    text: 'Buenos dias a todos!',
    ts: '1234567890.123456',
  },
};

export const mockPrivateChannel: SlackChannelFixture = {
  id: 'G1234567890',
  name: 'proyecto-secreto',
  name_normalized: 'proyecto-secreto',
  is_channel: false,
  is_group: true,
  is_im: false,
  is_mpim: false,
  is_private: true,
  is_archived: false,
  created: 1640995200,
  creator: 'U1234567890',
  members: ['U1234567890', 'U0987654321', 'U1122334455'],
  topic: {
    value: 'Planificacion del nuevo producto',
    creator: 'U1234567890',
    last_set: 1640995200,
  },
  purpose: {
    value: 'Solo para el core team',
    creator: 'U1234567890',
    last_set: 1640995200,
  },
  num_members: 5,
  unread_count: 3,
  unread_count_display: 3,
  latest: {
    type: 'message',
    user: 'U0987654321',
    text: 'Necesitamos mover el lanzamiento',
    ts: '1234567880.123456',
  },
};

export const mockDirectMessage: SlackChannelFixture = {
  id: 'D1234567890',
  name: '',
  is_channel: false,
  is_group: false,
  is_im: true,
  is_mpim: false,
  is_private: true,
  is_archived: false,
  created: 1672531200,
  creator: 'U0987654321',
  unread_count: 1,
  unread_count_display: 1,
  latest: {
    type: 'message',
    user: 'U0987654321',
    text: 'Nos vemos manana?',
    ts: '1234567870.123456',
  },
};

export const mockMultiPartyDM: SlackChannelFixture = {
  id: 'G0987654321',
  name: 'mpdm-user1--user2--user3-1',
  name_normalized: 'mpdm-user1--user2--user3-1',
  is_channel: false,
  is_group: false,
  is_im: false,
  is_mpim: true,
  is_private: true,
  is_archived: false,
  created: 1680307200,
  creator: 'U5555555555',
  members: ['U1234567890', 'U5555555555', 'U6666666666'],
  num_members: 3,
};

export const mockArchivedChannel: SlackChannelFixture = {
  id: 'C9876543210',
  name: 'proyecto-viejo',
  name_normalized: 'proyecto-viejo',
  is_channel: true,
  is_group: false,
  is_im: false,
  is_mpim: false,
  is_private: false,
  is_archived: true,
  created: 1577836800,
  creator: 'U1122334455',
  members: ['U1234567890', 'U1122334455'],
  topic: {
    value: 'Proyecto finalizado en 2020',
    creator: 'U1122334455',
    last_set: 1577836800,
  },
  purpose: {
    value: 'Archivado - ya no activo',
    creator: 'U1122334455',
    last_set: 1577836800,
  },
  num_members: 2,
};

export const mockChannelsList: SlackChannelFixture[] = [
  mockPublicChannel,
  mockPrivateChannel,
  mockDirectMessage,
  mockMultiPartyDM,
  mockArchivedChannel,
  createMockChannel({
    id: 'C5555555555',
    name: 'engineering',
    name_normalized: 'engineering',
    num_members: 45,
    is_private: false,
    is_archived: false,
  }),
  createMockChannel({
    id: 'C6666666666',
    name: 'design',
    name_normalized: 'design',
    num_members: 12,
    is_private: false,
    is_archived: false,
  }),
  createMockChannel({
    id: 'C7777777777',
    name: 'random',
    name_normalized: 'random',
    num_members: 150,
    is_private: false,
    is_archived: false,
  }),
];

export const createMockChannelsList = (
  count: number,
  options: { includeArchived?: boolean; includePrivate?: boolean } = {}
): SlackChannelFixture[] => {
  const channels: SlackChannelFixture[] = [];

  for (let i = 0; i < count; i++) {
    const isArchived = options.includeArchived ? Math.random() > 0.8 : false;
    const isPrivate = options.includePrivate ? Math.random() > 0.7 : false;

    channels.push(
      createMockChannel({
        id: `C${i.toString().padStart(10, '0')}`,
        name: `channel-${i + 1}`,
        name_normalized: `channel-${i + 1}`,
        is_private: isPrivate,
        is_archived: isArchived,
        is_channel: !isPrivate,
        is_group: isPrivate,
        num_members: Math.floor(Math.random() * 100) + 5,
      })
    );
  }

  return channels;
};
