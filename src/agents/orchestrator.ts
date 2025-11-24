import { getAnthropicClient } from './anthropicClient';
import { statuteResearchAgent, practicalAdvisorAgent } from './agentConfigs';
import type { AgentResponse } from '../types';
interface OrchestratorConfig {
  apiKey?: string;
  onStreamUpdate?: (content: string, agentName: string) => void;
}
export class AgentOrchestrator {
  private client: ReturnType<typeof getAnthropicClient>;
  private conversationHistory: Array<{role: 'user' | 'assistant', content: string}> = [];
  private onStreamUpdate?: (content: string, agentName: string) => void;
  constructor(config: OrchestratorConfig = {}) {
    this.client = getAnthropicClient(config.apiKey);
    this.onStreamUpdate = config.onStreamUpdate;
  }
  async processQuery(userQuery: string): Promise<AgentResponse[]> {
    this.conversationHistory.push({
      role: 'user',
      content: userQuery
    });
    const responses: AgentResponse[] = [];
    const statuteResponse = await this.queryAgent(
      statuteResearchAgent.systemPrompt,
      statuteResearchAgent.name,
      this.buildStatutePrompt(userQuery)
    );
    responses.push({
      content: statuteResponse,
      agentName: statuteResearchAgent.name
    });
    const advisorResponse = await this.queryAgent(
      practicalAdvisorAgent.systemPrompt,
      practicalAdvisorAgent.name,
      this.buildAdvisorPrompt(userQuery, statuteResponse)
    );
    responses.push({
      content: advisorResponse,
      agentName: practicalAdvisorAgent.name
    });
    this.conversationHistory.push({
      role: 'assistant',
      content: `[${statuteResearchAgent.name}]\n${statuteResponse}\n\n[${practicalAdvisorAgent.name}]\n${advisorResponse}`
    });
    return responses;
  }
  private buildStatutePrompt(query: string): string {
    return `The user has the following question about Florida law:
"${query}"
Please research the relevant Florida statutes and provide your analysis. Remember to cite specific statute numbers and explain the legal requirements clearly.`;
  }
  private buildAdvisorPrompt(query: string, statuteAnalysis: string): string {
    return `The user asked: "${query}"
The Statute Research Agent has provided the following analysis:
---
${statuteAnalysis}
---
Based on this statutory foundation, please provide practical guidance for the user. Remember to emphasize that this is educational information and not legal advice.`;
  }
  private async queryAgent(
    systemPrompt: string,
    agentName: string,
    userContent: string
  ): Promise<string> {
    let fullResponse = '';
    const stream = this.client.messages.stream({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [
        ...this.conversationHistory.slice(-6),
        { role: 'user', content: userContent }
      ]
    });
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        fullResponse += event.delta.text;
        if (this.onStreamUpdate) {
          this.onStreamUpdate(fullResponse, agentName);
        }
      }
    }
    return fullResponse;
  }
  clearHistory(): void {
    this.conversationHistory = [];
  }
}