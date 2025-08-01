import inquirer from 'inquirer';
import path from 'path';
import { GenerateOptions } from '../types';
import { Logger, getCurrentWorkingDir, pathExists } from '../utils';
import { CommandGenerator } from '../generators/CommandGenerator';
import { EventGenerator } from '../generators/EventGenerator';
import { SchemaGenerator } from '../generators/SchemaGenerator';

export async function generateCommand(
  type: 'command' | 'event' | 'schema',
  name: string,
  options?: GenerateOptions
): Promise<void> {
  try {
    const currentDir = getCurrentWorkingDir();
    const packageJsonPath = path.join(currentDir, 'package.json');
    
    // Check if we're in a valid Discord bot project
    if (!(await pathExists(packageJsonPath))) {
      Logger.error('This command must be run in a Discord bot project directory');
      Logger.info('Run "dscaffold create" to create a new project first');
      return;
    }

    const spinner = Logger.spinner(`Generating ${type}: ${name}...`);
    spinner.start();

    let generator;
    switch (type) {
      case 'command':
        generator = new CommandGenerator({
          name,
          category: options?.category || 'general',
          description: options?.description || `${name} command`,
          isSlash: options?.slash || false,
        });
        break;
      
      case 'event':
        generator = new EventGenerator({
          name,
          once: options?.once || false,
        });
        break;
      
      case 'schema':
        const schemaOptions = await getSchemaOptions(name, options);
        generator = new SchemaGenerator(schemaOptions);
        break;
      
      default:
        throw new Error(`Unknown generator type: ${type}`);
    }

    await generator.generate(currentDir);
    
    spinner.stop();
    Logger.success(`${type.charAt(0).toUpperCase() + type.slice(1)} "${name}" generated successfully!`);
    
  } catch (error) {
    Logger.error(`Failed to generate ${type}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    process.exit(1);
  }
}

async function getSchemaOptions(name: string, options?: GenerateOptions) {
  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'type',
      message: 'Choose database type:',
      choices: [
        { name: 'Mongoose (MongoDB)', value: 'mongoose' },
        { name: 'Prisma (SQL)', value: 'prisma' },
        { name: 'Sequelize (SQL)', value: 'sequelize' },
      ],
      default: options?.type || 'mongoose',
    },
    {
      type: 'input',
      name: 'fields',
      message: 'Enter field definitions (format: name:type:required, separated by commas):',
      default: 'id:string:true,name:string:true,createdAt:date:true',
      validate: (input: string) => {
        try {
          const fields = input.split(',').map(field => {
            const [name, type, required] = field.trim().split(':');
            if (!name || !type) {
              throw new Error('Invalid field format');
            }
            return { name, type, required: required === 'true' };
          });
          return fields.length > 0 || 'At least one field is required';
        } catch {
          return 'Invalid field format. Use: name:type:required (e.g., id:string:true)';
        }
      },
    },
  ]);

  const fields = answers.fields.split(',').map((field: string) => {
    const [fieldName, type, required] = field.trim().split(':');
    return {
      name: fieldName,
      type,
      required: required === 'true',
    };
  });

  return {
    name,
    type: answers.type,
    fields,
  };
}
