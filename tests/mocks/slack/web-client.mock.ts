/**
 * Mock completo del WebClient de Slack
 * Basado en @slack/web-api
 */

import { jest } from '@jest/globals';

export interface MockSlackClient {
  conversations: {
    history: jest.Mock;
    replies: jest.Mock;
    info: jest.Mock;
    list: jest.Mock;
  };
  search: {
    messages: jest.Mock;
  };
  users: {
    info: jest.Mock;
    identity: jest.Mock;
    conversations: jest.Mock;
  };
  auth: {
    test: jest.Mock;
  };
  chat: {
    getPermalink: jest.Mock;
  };
  usergroups: {
    list: jest.Mock;
  };
}

export const createMockSlackClient = (): MockSlackClient => ({
  conversations: {
    history: jest.fn(),
    replies: jest.fn(),
    info: jest.fn(),
    list: jest.fn(),
  },
  search: {
    messages: jest.fn(),
  },
  users: {
    info: jest.fn(),
    identity: jest.fn(),
    conversations: jest.fn(),
  },
  auth: {
    test: jest.fn(),
  },
  chat: {
    getPermalink: jest.fn(),
  },
  usergroups: {
    list: jest.fn(),
  },
});

// Mock factory para WebClient
export const mockWebClient = jest.fn();

export const resetMockSlackClient = (client: MockSlackClient): void => {
  Object.values(client).forEach(namespace => {
    Object.values(namespace).forEach(mock => {
      if (typeof mock === 'function' && 'mockClear' in (mock as jest.Mock)) {
        (mock as jest.Mock).mockClear();
      }
    });
  });
};
