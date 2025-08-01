#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { createProject } from './commands/create';
import { generateCommand } from './commands/generate';
import { version } from '../package.json';

const program = new Command();

program
  .name('dscaffold')
  .description('A TypeScript framework for scaffolding modular Discord bot projects with dynamic loading')
  .version(version);

// Main create command
program
  .command('create [project-name]')
  .description('Create a new Discord bot project')
  .option('-t, --template <template>', 'Use a specific template (basic, advanced)', 'basic')
  .option('-l, --language <language>', 'Choose language (typescript, javascript)', 'typescript')
  .option('--skip-install', 'Skip npm install')
  .action(createProject);

// Generate subcommands
const generateCmd = program
  .command('generate')
  .alias('g')
  .description('Generate components for your Discord bot');

generateCmd
  .command('command <name>')
  .description('Generate a new command')
  .option('-c, --category <category>', 'Command category', 'general')
  .option('-d, --description <description>', 'Command description')
  .option('--slash', 'Generate as slash command')
  .action((name, options) => generateCommand('command', name, options));

generateCmd
  .command('event <name>')
  .description('Generate a new event handler')
  .option('-o, --once', 'Event runs only once')
  .action((name, options) => generateCommand('event', name, options));

generateCmd
  .command('schema <name>')
  .description('Generate a database schema/model')
  .option('-t, --type <type>', 'Database type (mongoose, prisma, sequelize)', 'mongoose')
  .action((name, options) => generateCommand('schema', name, options));

// Error handling
program.on('command:*', () => {
  console.error(chalk.red(`Invalid command: ${program.args.join(' ')}`));
  console.log(chalk.yellow('See --help for a list of available commands.'));
  process.exit(1);
});

// Handle errors
process.on('uncaughtException', (error) => {
  console.error(chalk.red('Unexpected error:'), error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error(chalk.red('Unhandled promise rejection:'), reason);
  process.exit(1);
});

program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
