import Anthropic from '@anthropic-ai/sdk';
let clientInstance: Anthropic | null = null;
export function getAnthropicClient(apiKey?: string): Anthropic {
  const key = apiKey || import.meta.env.VITE_ANTHROPIC_API_KEY;
  if (!key) {
    throw new Error('Anthropic API key is required. Set VITE_ANTHROPIC_API_KEY or provide a key.');
  }
  if (!clientInstance || apiKey) {
    clientInstance = new Anthropic({
      apiKey: key,
      dangerouslyAllowBrowser: true
    });
  }
  return clientInstance;
}
export function clearClient(): void {
  clientInstance = null;
}