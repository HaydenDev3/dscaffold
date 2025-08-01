import { Client, Collection } from 'discord.js';
import fs from 'fs';
import path from 'path';

export interface Command {
  name: string;
  description: string;
  category?: string;
  execute: (...args: any[]) => void;
  data?: any; // For slash commands
}

export interface Event {
  name: string;
  once?: boolean;
  execute: (...args: any[]) => void;
}

export class Dscaffold {
  public commands: Collection<string, Command>;
  public categories: Collection<string, Command[]>;

  constructor() {
    this.commands = new Collection();
    this.categories = new Collection();
  }

  /**
   * Dynamically load commands from a directory
   * @param client - Discord.js Client instance
   * @param commandsPath - Path to commands directory (relative to project root)
   * @param options - Loading options
   */
  async loadCommands(
    client: Client,
    commandsPath: string,
    options: {
      recursive?: boolean;
      fileExtensions?: string[];
      excludeDirs?: string[];
    } = {}
  ): Promise<void> {
    const {
      recursive = true,
      fileExtensions = ['.js', '.ts'],
      excludeDirs = ['node_modules', '.git', 'dist']
    } = options;

    const resolvedPath = path.resolve(commandsPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Commands directory not found: ${resolvedPath}`);
    }

    await this.loadCommandsRecursive(client, resolvedPath, recursive, fileExtensions, excludeDirs);

    console.log(`✅ Loaded ${this.commands.size} commands from ${commandsPath}`);
    
    // Log categories
    this.categories.forEach((commands: Command[], category: string) => {
      console.log(`   📁 ${category}: ${commands.length} commands`);
    });
  }

  /**
   * Dynamically load events from a directory
   * @param client - Discord.js Client instance
   * @param eventsPath - Path to events directory (relative to project root)
   * @param options - Loading options
   */
  async loadEvents(
    client: Client,
    eventsPath: string,
    options: {
      recursive?: boolean;
      fileExtensions?: string[];
      excludeDirs?: string[];
    } = {}
  ): Promise<void> {
    const {
      recursive = true,
      fileExtensions = ['.js', '.ts'],
      excludeDirs = ['node_modules', '.git', 'dist']
    } = options;

    const resolvedPath = path.resolve(eventsPath);

    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Events directory not found: ${resolvedPath}`);
    }

    let eventCount = 0;
    await this.loadEventsRecursive(client, resolvedPath, recursive, fileExtensions, excludeDirs, (count) => {
      eventCount = count;
    });

    console.log(`✅ Loaded ${eventCount} events from ${eventsPath}`);
  }

  /**
   * Get command by name
   */
  getCommand(name: string): Command | undefined {
    return this.commands.get(name);
  }

  /**
   * Get commands by category
   */
  getCommandsByCategory(category: string): Command[] {
    return this.categories.get(category) || [];
  }

  /**
   * Get all categories
   */
  getCategories(): string[] {
    return Array.from(this.categories.keys());
  }

  private async loadCommandsRecursive(
    client: Client,
    dirPath: string,
    recursive: boolean,
    fileExtensions: string[],
    excludeDirs: string[]
  ): Promise<void> {
    const items = fs.readdirSync(dirPath);

    for (const item of items) {
      const itemPath = path.join(dirPath, item);
      const stat = fs.statSync(itemPath);

      if (stat.isDirectory()) {
        if (recursive && !excludeDirs.includes(item)) {
          await this.loadCommandsRecursive(client, itemPath, recursive, fileExtensions, excludeDirs);
        }
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (fileExtensions.includes(ext)) {
          try {
            // Clear require cache for hot reloading in development
            delete require.cache[require.resolve(itemPath)];
            const commandModule = require(itemPath);
            
            // Handle both module.exports and export default
            const command = commandModule.default || commandModule;
            
            if (this.isValidCommand(command)) {
              this.commands.set(command.name, command);
              
              // Organize by category
              const category = command.category || 'general';
              if (!this.categories.has(category)) {
                this.categories.set(category, []);
              }
              this.categories.get(category)!.push(command);
              
              console.log(`   📄 Loaded command: ${command.name} (${category})`);
            } else {
              console.warn(`   ⚠️  Invalid command file: ${itemPath}`);
            }
          } catch (error) {
            console.error(`   ❌ Error loading command from ${itemPath}:`, error);
          }
        }
      }
    }
  }

  private async loadEventsRecursive(
    client: Client,
    dirPath: string,
    recursive: boolean,
    fileExtensions: string[],
    excludeDirs: string[],
    onEventLoad: (count: number) => void
  ): Promise<void> {
    const items = fs.readdirSync(dirPath);
    let eventCount = 0;

    for (const item of items) {
      const itemPath = path.join(dirPath, item);
      const stat = fs.statSync(itemPath);

      if (stat.isDirectory()) {
        if (recursive && !excludeDirs.includes(item)) {
          await this.loadEventsRecursive(client, itemPath, recursive, fileExtensions, excludeDirs, onEventLoad);
        }
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (fileExtensions.includes(ext)) {
          try {
            // Clear require cache for hot reloading in development
            delete require.cache[require.resolve(itemPath)];
            const eventModule = require(itemPath);
            
            // Handle both module.exports and export default
            const event = eventModule.default || eventModule;
            
            if (this.isValidEvent(event)) {
              if (event.once) {
                client.once(event.name, (...args: any[]) => event.execute(...args));
              } else {
                client.on(event.name, (...args: any[]) => event.execute(...args));
              }
              
              eventCount++;
              console.log(`   📄 Loaded event: ${event.name} (${event.once ? 'once' : 'on'})`);
            } else {
              console.warn(`   ⚠️  Invalid event file: ${itemPath}`);
            }
          } catch (error) {
            console.error(`   ❌ Error loading event from ${itemPath}:`, error);
          }
        }
      }
    }

    onEventLoad(eventCount);
  }

  private isValidCommand(command: any): command is Command {
    return (
      command &&
      typeof command === 'object' &&
      typeof command.name === 'string' &&
      typeof command.execute === 'function'
    );
  }

  private isValidEvent(event: any): event is Event {
    return (
      event &&
      typeof event === 'object' &&
      typeof event.name === 'string' &&
      typeof event.execute === 'function'
    );
  }

  /**
   * Reload commands (useful for development)
   */
  async reloadCommands(client: Client, commandsPath: string): Promise<void> {
    this.commands.clear();
    this.categories.clear();
    await this.loadCommands(client, commandsPath);
  }

  /**
   * Reload a specific command
   */
  async reloadCommand(commandName: string, commandsPath: string): Promise<boolean> {
    // Find the command file
    const commandFile = this.findCommandFile(commandName, commandsPath);
    if (!commandFile) {
      return false;
    }

    try {
      // Clear require cache
      delete require.cache[require.resolve(commandFile)];
      const commandModule = require(commandFile);
      const command = commandModule.default || commandModule;

      if (this.isValidCommand(command)) {
        this.commands.set(command.name, command);
        console.log(`✅ Reloaded command: ${command.name}`);
        return true;
      }
    } catch (error) {
      console.error(`❌ Error reloading command ${commandName}:`, error);
    }

    return false;
  }

  private findCommandFile(commandName: string, basePath: string): string | null {
    const searchPaths = [
      path.join(basePath, `${commandName}.js`),
      path.join(basePath, `${commandName}.ts`),
      path.join(basePath, `${commandName}/index.js`),
      path.join(basePath, `${commandName}/index.ts`),
    ];

    for (const searchPath of searchPaths) {
      if (fs.existsSync(searchPath)) {
        return searchPath;
      }
    }

    // Recursive search
    return this.findCommandFileRecursive(commandName, basePath);
  }

  private findCommandFileRecursive(commandName: string, dirPath: string): string | null {
    if (!fs.existsSync(dirPath)) return null;

    const items = fs.readdirSync(dirPath);

    for (const item of items) {
      const itemPath = path.join(dirPath, item);
      const stat = fs.statSync(itemPath);

      if (stat.isDirectory()) {
        const result = this.findCommandFileRecursive(commandName, itemPath);
        if (result) return result;
      } else if (stat.isFile()) {
        const name = path.basename(item, path.extname(item));
        if (name === commandName) {
          return itemPath;
        }
      }
    }

    return null;
  }
}

// Create a singleton instance
export const dscaffold = new Dscaffold();

// Export for convenience
export { dscaffold as default };
