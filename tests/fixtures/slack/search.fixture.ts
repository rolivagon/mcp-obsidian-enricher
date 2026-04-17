/**
 * Fixtures para búsqueda de mensajes en Slack
 * Basado en la estructura real de la API de Slack
 */

import { SlackMessageFixture } from './message.fixture.js';

export interface SlackSearchMatch {
  type: string;
  user: string;
  username?: string;
  ts: string;
  text: string;
  permalink: string;
  channel: {
    id: string;
    name: string;
  };
  previous?: {
    type: string;
    user: string;
    username: string;
    ts: string;
    text: string;
  };
  previous_2?: {
    type: string;
    user: string;
    username: string;
    ts: string;
    text: string;
  };
  next?: {
    type: string;
    user: string;
    username: string;
    ts: string;
    text: string;
  };
  next_2?: {
    type: string;
    user: string;
    username: string;
    ts: string;
    text: string;
  };
}

export interface SlackSearchResponse {
  query: string;
  total: number;
  pagination: {
    total_count: number;
    page: number;
    per_page: number;
    page_count: number;
    first: number;
    last: number;
  };
  matches: SlackSearchMatch[];
}

export const createMockSearchMatch = (
  overrides: Partial<SlackSearchMatch> = {}
): SlackSearchMatch => ({
  type: 'message',
  user: 'U5555555555',
  username: 'colleague',
  ts: '1234567890.123456',
  text: 'Hey <@U1234567890> necesito tu ayuda con esto',
  permalink: 'https://example.slack.com/archives/C1234567890/p1234567890123456',
  channel: {
    id: 'C1234567890',
    name: 'general',
  },
  previous: {
    type: 'message',
    user: 'U6666666666',
    username: 'otheruser',
    ts: '1234567885.123456',
    text: 'Alguien sabe como resolver este bug?',
  },
  next: {
    type: 'message',
    user: 'U1234567890',
    username: 'johndoe',
    ts: '1234567895.123456',
    text: 'Claro, dime que necesitas',
  },
  ...overrides,
});

export const mockMentionSearchResults: SlackSearchResponse = {
  query: '@johndoe',
  total: 5,
  pagination: {
    total_count: 5,
    page: 1,
    per_page: 20,
    page_count: 1,
    first: 1,
    last: 5,
  },
  matches: [
    createMockSearchMatch({
      ts: '1234568000.123456',
      text: '<@U1234567890> revisa este PR cuando puedas',
      channel: { id: 'C1234567890', name: 'engineering' },
      permalink: 'https://example.slack.com/archives/C1234567890/p1234568000123456',
    }),
    createMockSearchMatch({
      ts: '1234567990.123456',
      text: 'Gracias <@U1234567890> por la ayuda de ayer!',
      channel: { id: 'C5555555555', name: 'general' },
      permalink: 'https://example.slack.com/archives/C5555555555/p1234567990123456',
    }),
    createMockSearchMatch({
      ts: '1234567980.123456',
      text: '<@U1234567890> tienes un minuto para hablar?',
      channel: { id: 'C6666666666', name: 'design' },
      permalink: 'https://example.slack.com/archives/C6666666666/p1234567980123456',
    }),
    createMockSearchMatch({
      ts: '1234567970.123456',
      text: 'Hey <@U1234567890> que opinas de esta propuesta?',
      channel: { id: 'C1234567890', name: 'engineering' },
      permalink: 'https://example.slack.com/archives/C1234567890/p1234567970123456',
    }),
    createMockSearchMatch({
      ts: '1234567960.123456',
      text: '<@U1234567890> el deployment fallo, puedes revisar?',
      channel: { id: 'C7777777777', name: 'devops' },
      permalink: 'https://example.slack.com/archives/C7777777777/p1234567960123456',
    }),
  ],
};

export const mockPaginatedSearchResults = {
  page1: {
    query: '@johndoe',
    total: 50,
    pagination: {
      total_count: 50,
      page: 1,
      per_page: 20,
      page_count: 3,
      first: 1,
      last: 20,
    },
    matches: Array.from({ length: 20 }, (_, i) =>
      createMockSearchMatch({
        ts: `${1234567800 + i * 10}.123456`,
        text: `Mensaje de prueba ${i + 1} con <@U1234567890> mencionado`,
        channel: {
          id: `C${((i % 5) + 1).toString().repeat(10)}`,
          name: `channel-${(i % 5) + 1}`,
        },
        permalink: `https://example.slack.com/archives/C${((i % 5) + 1).toString().repeat(10)}/p${1234567800 + i * 10}123456`,
      })
    ),
  },
  page2: {
    query: '@johndoe',
    total: 50,
    pagination: {
      total_count: 50,
      page: 2,
      per_page: 20,
      page_count: 3,
      first: 21,
      last: 40,
    },
    matches: Array.from({ length: 20 }, (_, i) =>
      createMockSearchMatch({
        ts: `${1234567600 + i * 10}.123456`,
        text: `Mensaje de prueba ${i + 21} con <@U1234567890> mencionado`,
        channel: {
          id: `C${((i % 5) + 1).toString().repeat(10)}`,
          name: `channel-${(i % 5) + 1}`,
        },
        permalink: `https://example.slack.com/archives/C${((i % 5) + 1).toString().repeat(10)}/p${1234567600 + i * 10}123456`,
      })
    ),
  },
  page3: {
    query: '@johndoe',
    total: 50,
    pagination: {
      total_count: 50,
      page: 3,
      per_page: 20,
      page_count: 3,
      first: 41,
      last: 50,
    },
    matches: Array.from({ length: 10 }, (_, i) =>
      createMockSearchMatch({
        ts: `${1234567400 + i * 10}.123456`,
        text: `Mensaje de prueba ${i + 41} con <@U1234567890> mencionado`,
        channel: {
          id: `C${((i % 5) + 1).toString().repeat(10)}`,
          name: `channel-${(i % 5) + 1}`,
        },
        permalink: `https://example.slack.com/archives/C${((i % 5) + 1).toString().repeat(10)}/p${1234567400 + i * 10}123456`,
      })
    ),
  },
};

export const mockEmptySearchResults: SlackSearchResponse = {
  query: '@nonexistentuser',
  total: 0,
  pagination: {
    total_count: 0,
    page: 1,
    per_page: 20,
    page_count: 0,
    first: 0,
    last: 0,
  },
  matches: [],
};

export const mockSearchWithHighlights: SlackSearchResponse = {
  query: '@johndoe deployment',
  total: 3,
  pagination: {
    total_count: 3,
    page: 1,
    per_page: 20,
    page_count: 1,
    first: 1,
    last: 3,
  },
  matches: [
    createMockSearchMatch({
      ts: '1234568000.123456',
      text: '<@U1234567890> el deployment a produccion esta listo',
      channel: { id: 'C7777777777', name: 'devops' },
      permalink: 'https://example.slack.com/archives/C7777777777/p1234568000123456',
      previous: {
        type: 'message',
        user: 'U6666666666',
        username: 'devops',
        ts: '1234567995.123456',
        text: 'Estamos preparando el deployment',
      },
      next: {
        type: 'message',
        user: 'U1234567890',
        username: 'johndoe',
        ts: '1234568005.123456',
        text: 'Perfecto, gracias por avisar',
      },
    }),
    createMockSearchMatch({
      ts: '1234567900.123456',
      text: 'Hubo un error en el deployment <@U1234567890>',
      channel: { id: 'C1234567890', name: 'engineering' },
      permalink: 'https://example.slack.com/archives/C1234567890/p1234567900123456',
    }),
    createMockSearchMatch({
      ts: '1234567800.123456',
      text: '<@U1234567890> revisa los logs del deployment',
      channel: { id: 'C7777777777', name: 'devops' },
      permalink: 'https://example.slack.com/archives/C7777777777/p1234567800123456',
    }),
  ],
};
