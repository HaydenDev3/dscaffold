import path from 'path';
import { EventTemplate } from '../types';
import { writeFile, pathExists, toPascalCase } from '../utils';
import { TemplateRenderer } from './TemplateRenderer';

export class EventGenerator {
  private config: EventTemplate;
  private templateRenderer: TemplateRenderer;

  constructor(config: EventTemplate) {
    this.config = config;
    this.templateRenderer = new TemplateRenderer();
  }

  async generate(targetPath: string): Promise<void> {
    // Determine if project uses TypeScript
    const tsConfigExists = await pathExists(path.join(targetPath, 'tsconfig.json'));
    const extension = tsConfigExists ? 'ts' : 'js';
    
    const eventsDir = path.join(targetPath, 'src', 'events');
    const filePath = path.join(eventsDir, `${this.config.name}.${extension}`);
    
    const template = tsConfigExists ? this.getTypeScriptTemplate() : this.getJavaScriptTemplate();
    const content = this.templateRenderer.render(template, {
      name: this.config.name,
      once: this.config.once,
      className: toPascalCase(this.config.name),
    });
    
    await writeFile(filePath, content);
  }

  private getTypeScriptTemplate(): string {
    const eventTypes = this.getEventTypeImports(this.config.name);
    
    return `import { ${eventTypes.join(', ')} } from 'discord.js';

module.exports = {
  name: '{{name}}',
  once: {{once}},
  
  execute(${this.getEventParameters()}) {
    console.log('{{name}} event triggered');
    // Add your event logic here
  },
};`;
  }

  private getJavaScriptTemplate(): string {
    return `module.exports = {
  name: '{{name}}',
  once: {{once}},
  
  execute(${this.getEventParameters()}) {
    console.log('{{name}} event triggered');
    // Add your event logic here
  },
};`;
  }

  private getEventTypeImports(eventName: string): string[] {
    const eventTypeMap: Record<string, string[]> = {
      ready: ['Client'],
      messageCreate: ['Message'],
      interactionCreate: ['Interaction'],
      guildMemberAdd: ['GuildMember'],
      guildMemberRemove: ['GuildMember', 'User'],
      guildCreate: ['Guild'],
      guildDelete: ['Guild'],
      voiceStateUpdate: ['VoiceState'],
      error: [],
      warn: [],
      debug: [],
    };

    return eventTypeMap[eventName] || ['Client'];
  }

  private getEventParameters(): string {
    const parameterMap: Record<string, string> = {
      ready: 'client',
      messageCreate: 'message',
      interactionCreate: 'interaction',
      guildMemberAdd: 'member',
      guildMemberRemove: 'member',
      guildCreate: 'guild',
      guildDelete: 'guild',
      voiceStateUpdate: 'oldState, newState',
      error: 'error',
      warn: 'info',
      debug: 'info',
    };

    return parameterMap[this.config.name] || '...args';
  }
}
