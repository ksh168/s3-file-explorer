#!/usr/bin/env node

/**
 * Enhanced build script for Windows
 * This script builds the S3 File Explorer app for Windows
 * with improved error handling and progress reporting
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// ANSI color codes for prettier output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  underscore: '\x1b[4m',
  blink: '\x1b[5m',
  reverse: '\x1b[7m',
  hidden: '\x1b[8m',
  
  fg: {
    black: '\x1b[30m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m'
  },
  
  bg: {
    black: '\x1b[40m',
    red: '\x1b[41m',
    green: '\x1b[42m',
    yellow: '\x1b[43m',
    blue: '\x1b[44m',
    magenta: '\x1b[45m',
    cyan: '\x1b[46m',
    white: '\x1b[47m'
  }
};

/**
 * Print colorful status messages
 */
function printHeader(message) {
  console.log('\n' + colors.bright + colors.fg.blue + '='.repeat(message.length + 8) + colors.reset);
  console.log(colors.bright + colors.fg.blue + '    ' + message + '    ' + colors.reset);
  console.log(colors.bright + colors.fg.blue + '='.repeat(message.length + 8) + colors.reset + '\n');
}

function printSuccess(message) {
  console.log(colors.fg.green + '✓ ' + message + colors.reset);
}

function printError(message) {
  console.log(colors.fg.red + '✗ ' + message + colors.reset);
}

/**
 * Execute a shell command with pretty output
 */
function execute(command, message) {
  console.log(colors.fg.cyan + '> ' + command + colors.reset);
  try {
    execSync(command, { stdio: 'inherit' });
    printSuccess(message || 'Command executed successfully');
    return true;
  } catch (error) {
    printError(`Failed to execute: ${command}`);
    console.error(error.message);
    return false;
  }
}

// Start the build process
printHeader('Building S3 File Explorer for Windows');

// Clean up previous build artifacts
printHeader('Cleaning up previous builds');
try {
  if (fs.existsSync('release')) {
    execute('rm -rf release', 'Previous build artifacts cleaned up');
  } else {
    printSuccess('No previous build artifacts found');
  }
} catch (error) {
  printError('Failed to clean up previous builds');
  console.error(error);
}

// Build the web application
printHeader('Building the web application');
if (!execute('npm run build', 'Web application built successfully')) {
  process.exit(1);
}

// Package for Windows
printHeader('Building Windows installer');
if (!execute('npm run electron:build -- --win', 'Windows installer built successfully')) {
  process.exit(1);
}

// Check if the build was successful
const releaseDir = path.join(process.cwd(), 'release');
if (fs.existsSync(releaseDir)) {
  const files = fs.readdirSync(releaseDir);
  if (files.length > 0) {
    printHeader('Build Completed Successfully!');
    console.log(colors.bright + 'The following files were generated:' + colors.reset);
    files.forEach(file => {
      console.log(colors.fg.yellow + '- ' + file + colors.reset);
    });
    console.log('\n' + colors.bright + 'The Windows installer can be found in the ' + 
                colors.fg.green + 'release' + colors.reset + colors.bright + ' directory.' + colors.reset);
  } else {
    printError('No files were generated in the release directory');
    process.exit(1);
  }
} else {
  printError('Release directory not found');
  process.exit(1);
} 