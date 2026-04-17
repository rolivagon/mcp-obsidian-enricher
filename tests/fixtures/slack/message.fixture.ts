/**
 * Fixtures para mensajes de Slack
 * Basado en la estructura real de la API de Slack
 */

export interface SlackMessageFixture {
  type: string;
  user: string;
  text: string;
  ts: string;
  thread_ts?: string;
  reply_count?: number;
  reply_users?: string[];
  reactions?: Array<{
    name: string;
    users: string[];
    count: number;
  }>;
  attachments?: Array<{
    title?: string;
    text?: string;
    fallback: string;
  }>;
  blocks?: unknown[];
  edited?: {
    user: string;
    ts: string;
  };
}

// Import from user.fixture to avoid duplication
import { mockAuthenticatedUser } from './user.fixture.js';
const mockUserId = mockAuthenticatedUser.id;
export const mockBotId = 'B0987654321';
export const mockChannelId = 'C1234567890';
export const mockThreadTs = '1234567890.123456';

export const createMockMessage = (
  overrides: Partial<SlackMessageFixture> = {}
): SlackMessageFixture => ({
  type: 'message',
  user: mockUserId,
  text: 'Este es un mensaje de prueba',
  ts: `${Date.now()}.${Math.floor(Math.random() * 1000000)}`,
  ...overrides,
});

export const mockParentMessage: SlackMessageFixture = {
  type: 'message',
  user: mockUserId,
  text: 'Hola equipo, tengo una pregunta sobre el proyecto',
  ts: mockThreadTs,
  reply_count: 3,
  reply_users: [mockUserId, 'U0987654321', 'U1122334455'],
  reactions: [
    {
      name: 'thumbsup',
      users: ['U0987654321'],
      count: 1,
    },
  ],
};

export const mockThreadReplies: SlackMessageFixture[] = [
  {
    type: 'message',
    user: 'U0987654321',
    text: 'Claro, dime cual es tu duda <@U1234567890>',
    ts: '1234567891.123456',
    thread_ts: mockThreadTs,
  },
  {
    type: 'message',
    user: mockUserId,
    text: 'Necesito saber si el deadline sigue siendo el viernes',
    ts: '1234567892.123456',
    thread_ts: mockThreadTs,
  },
  {
    type: 'message',
    user: 'U1122334455',
    text: 'Si, confirmado. Tenemos hasta el viernes 5pm',
    ts: '1234567893.123456',
    thread_ts: mockThreadTs,
    reactions: [
      {
        name: 'white_check_mark',
        users: [mockUserId, 'U0987654321'],
        count: 2,
      },
    ],
  },
];

export const mockMessagesWithMentions: SlackMessageFixture[] = [
  {
    type: 'message',
    user: 'U5555555555',
    text: 'Hey <@U1234567890> necesito tu ayuda con el codigo',
    ts: '1234567900.123456',
  },
  {
    type: 'message',
    user: 'U6666666666',
    text: '<@U1234567890> revisa el PR cuando puedas por favor',
    ts: '1234567905.123456',
  },
  {
    type: 'message',
    user: 'U7777777777',
    text: 'Gracias <@U1234567890> por la ayuda de ayer!',
    ts: '1234567910.123456',
    reactions: [
      {
        name: 'heart',
        users: [mockUserId],
        count: 1,
      },
    ],
  },
];

export const mockDirectMessageFixture: SlackMessageFixture = {
  type: 'message',
  user: 'U0987654321',
  text: 'Hola, tienes tiempo para una llamada rapida?',
  ts: '1234567920.123456',
};

export const mockMessageWithAttachment: SlackMessageFixture = {
  type: 'message',
  user: mockUserId,
  text: 'Aqui esta el documento que mencione',
  ts: '1234567930.123456',
  attachments: [
    {
      title: 'Especificacion_Tecnica.pdf',
      text: 'PDF • 2.5 MB',
      fallback: 'Especificacion_Tecnica.pdf',
    },
  ],
};

export const mockBotMessage: SlackMessageFixture = {
  type: 'message',
  user: mockBotId,
  text: 'Deployment completado exitosamente',
  ts: '1234567940.123456',
  attachments: [
    {
      title: 'Build #1234',
      text: 'Status: Success',
      fallback: 'Build exitoso',
    },
  ],
};

export const mockMessageWithBlocks: SlackMessageFixture = {
  type: 'message',
  user: mockBotId,
  text: 'Nueva tarea asignada',
  ts: '1234567950.123456',
  blocks: [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*Nueva tarea asignada*',
      },
    },
    {
      type: 'section',
      fields: [
        {
          type: 'mrkdwn',
          text: '*Proyecto:*\nWebsite Redesign',
        },
        {
          type: 'mrkdwn',
          text: '*Prioridad:*\nAlta',
        },
      ],
    },
  ],
};

export const createMockMessageHistory = (
  count: number,
  baseTs: number = Date.now()
): SlackMessageFixture[] => {
  return Array.from({ length: count }, (_, i) =>
    createMockMessage({
      ts: `${baseTs - i * 1000}.${Math.floor(Math.random() * 1000000)}`,
      text: `Mensaje de prueba numero ${i + 1}`,
    })
  );
};
