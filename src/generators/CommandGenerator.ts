import path from 'path';
import { CommandTemplate } from '../types';
import { writeFile, pathExists, toPascalCase } from '../utils';
import { TemplateRenderer } from './TemplateRenderer';

export class CommandGenerator {
  private config: CommandTemplate;
  private templateRenderer: TemplateRenderer;

  constructor(config: CommandTemplate) {
    this.config = config;
    this.templateRenderer = new TemplateRenderer();
  }

  async generate(targetPath: string): Promise<void> {
    // Determine if project uses TypeScript
    const tsConfigExists = await pathExists(path.join(targetPath, 'tsconfig.json'));
    const extension = tsConfigExists ? 'ts' : 'js';
    
    const commandsDir = path.join(targetPath, 'src', 'commands');
    const filePath = path.join(commandsDir, `${this.config.name}.${extension}`);
    
    const template = tsConfigExists ? this.getTypeScriptTemplate() : this.getJavaScriptTemplate();
    const content = this.templateRenderer.render(template, {
      name: this.config.name,
      description: this.config.description,
      category: this.config.category,
      isSlash: this.config.isSlash,
      className: toPascalCase(this.config.name),
    });
    
    await writeFile(filePath, content);
  }

  private getTypeScriptTemplate(): string {
    if (this.config.isSlash) {
      return `import { SlashCommandBuilder, CommandInteraction } from 'discord.js';

module.exports = {
  data: new SlashCommandBuilder()
    .setName('{{name}}')
    .setDescription('{{description}}'),
  
  category: '{{category}}',
  
  async execute(interaction: CommandInteraction) {
    await interaction.reply('{{description}} command executed!');
  },
};`;
    } else {
      return `import { Message } from 'discord.js';

module.exports = {
  name: '{{name}}',
  description: '{{description}}',
  category: '{{category}}',
  
  execute(message: Message, args: string[]) {
    message.reply('{{description}} command executed!');
  },
};`;
    }
  }

  private getJavaScriptTemplate(): string {
    if (this.config.isSlash) {
      return `const { SlashCommandBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('{{name}}')
    .setDescription('{{description}}'),
  
  category: '{{category}}',
  
  async execute(interaction) {
    await interaction.reply('{{description}} command executed!');
  },
};`;
    } else {
      return `module.exports = {
  name: '{{name}}',
  description: '{{description}}',
  category: '{{category}}',
  
  execute(message, args) {
    message.reply('{{description}} command executed!');
  },
};`;
    }
  }
}
