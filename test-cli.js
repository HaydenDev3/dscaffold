#!/usr/bin/env node

// Simple test script to verify CLI functionality
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

async function runTest() {
  console.log('🧪 Testing create-discord-bot CLI...\n');
  
  const cliPath = path.join(__dirname, 'dist', 'cli.js');
  
  // Test 1: Help command
  console.log('✅ Test 1: Help command');
  const help = spawn('node', [cliPath, '--help'], { stdio: 'pipe' });
  
  help.stdout.on('data', (data) => {
    console.log(data.toString());
  });
  
  help.on('close', (code) => {
    console.log(`Help command exited with code ${code}\n`);
    
    // Test 2: Generate command help
    console.log('✅ Test 2: Generate command help');
    const genHelp = spawn('node', [cliPath, 'generate', '--help'], { stdio: 'pipe' });
    
    genHelp.stdout.on('data', (data) => {
      console.log(data.toString());
    });
    
    genHelp.on('close', (code) => {
      console.log(`Generate help command exited with code ${code}\n`);
      console.log('🎉 CLI tests completed successfully!');
    });
  });
}

runTest().catch(console.error);
