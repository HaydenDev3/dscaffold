import inquirer from 'inquirer';
import path from 'path';
import { ProjectConfig } from '../types';
import { Logger, validateProjectName, getCurrentWorkingDir } from '../utils';
import { ProjectGenerator } from '../generators/ProjectGenerator';

export async function createProject(
  projectName?: string,
  options?: {
    template?: string;
    language?: string;
    skipInstall?: boolean;
  }
): Promise<void> {
  try {
    const spinner = Logger.spinner('Setting up your Discord bot project...');
    
    // Get project name if not provided
    if (!projectName) {
      const nameAnswer = await inquirer.prompt([
        {
          type: 'input',
          name: 'name',
          message: 'What is your project name?',
          default: 'my-discord-bot',
          validate: (input: string) => {
            if (!validateProjectName(input)) {
              return 'Please enter a valid project name (alphanumeric, hyphens, and underscores only)';
            }
            return true;
          },
        },
      ]);
      projectName = nameAnswer.name;
    }

    if (!projectName || !validateProjectName(projectName)) {
      Logger.error('Invalid project name. Use only alphanumeric characters, hyphens, and underscores.');
      return;
    }

    // Interactive prompts for project configuration
    const config = await getProjectConfig(projectName, options);
    
    spinner.start();
    
    // Generate the project
    const generator = new ProjectGenerator(config);
    const projectPath = path.join(getCurrentWorkingDir(), projectName);
    
    await generator.generate(projectPath);
    
    spinner.stop();
    
    Logger.success(`Discord bot project "${projectName}" created successfully!`);
    Logger.info('Next steps:');
    console.log(`  cd ${projectName}`);
    console.log('  npm install');
    console.log('  npm run dev');
    
  } catch (error) {
    Logger.error(`Failed to create project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    process.exit(1);
  }
}

async function getProjectConfig(
  projectName: string,
  options?: {
    template?: string;
    language?: string;
    skipInstall?: boolean;
  }
): Promise<ProjectConfig> {
  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'language',
      message: 'Choose your preferred language:',
      choices: [
        { name: 'TypeScript (Recommended)', value: 'typescript' },
        { name: 'JavaScript', value: 'javascript' },
      ],
      default: options?.language || 'typescript',
    },
    {
      type: 'list',
      name: 'template',
      message: 'Choose a template:',
      choices: [
        { name: 'Basic - Essential bot setup', value: 'basic' },
        { name: 'Advanced - Full-featured with database and logging', value: 'advanced' },
      ],
      default: options?.template || 'basic',
    },
    {
      type: 'input',
      name: 'prefix',
      message: 'Bot command prefix:',
      default: '!',
      validate: (input: string) => input.length > 0 || 'Prefix cannot be empty',
    },
    {
      type: 'checkbox',
      name: 'intents',
      message: 'Select Discord bot intents:',
      choices: [
        { name: 'Guilds', value: 'Guilds', checked: true },
        { name: 'Guild Messages', value: 'GuildMessages', checked: true },
        { name: 'Message Content', value: 'MessageContent', checked: true },
        { name: 'Guild Members', value: 'GuildMembers' },
        { name: 'Guild Voice States', value: 'GuildVoiceStates' },
        { name: 'Guild Presences', value: 'GuildPresences' },
      ],
    },
    {
      type: 'confirm',
      name: 'database',
      message: 'Include database integration?',
      default: false,
      when: (answers) => answers.template === 'advanced',
    },
    {
      type: 'confirm',
      name: 'logging',
      message: 'Include advanced logging?',
      default: true,
      when: (answers) => answers.template === 'advanced',
    },
    {
      type: 'confirm',
      name: 'eslint',
      message: 'Include ESLint for code linting?',
      default: true,
    },
    {
      type: 'confirm',
      name: 'prettier',
      message: 'Include Prettier for code formatting?',
      default: true,
    },
    {
      type: 'confirm',
      name: 'docker',
      message: 'Include Docker configuration?',
      default: false,
      when: (answers) => answers.template === 'advanced',
    },
  ]);

  return {
    name: projectName,
    language: answers.language,
    template: answers.template,
    features: {
      database: answers.database || false,
      logging: answers.logging || false,
      eslint: answers.eslint,
      prettier: answers.prettier,
      docker: answers.docker || false,
    },
    botSettings: {
      token: '',
      prefix: answers.prefix,
      intents: answers.intents,
    },
  };
}
