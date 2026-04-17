/**
 * SearchSlackChannelMentions - Busca menciones @usuario en canales específicos
 * Obliga a proporcionar una lista de canales para la búsqueda
 */

import { 
  SearchSlackUserMentions, 
  SearchSlackUserMentionsInput, 
  SearchSlackUserMentionsResult 
} from './SearchSlackUserMentions.js';

export class SearchSlackChannelMentions extends SearchSlackUserMentions {
  async execute(input: SearchSlackUserMentionsInput): Promise<SearchSlackUserMentionsResult> {
    if (!input.channels || input.channels.length === 0) {
      throw new Error('At least one channel ID is required for search_slack_channel_mentions');
    }

    // El resto de la lógica es idéntica a menciones de usuario pero acotada a canales
    return super.execute(input);
  }
}
