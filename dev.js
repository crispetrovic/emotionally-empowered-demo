#!/usr/bin/env node

/**
 * A simplified script to start the Next.js development server
 * with proper error handling and port management
 */

const { execSync, spawn } = require('child_process');
const PORT = 3001;

// Function to check if a port is in use
function isPortInUse(port) {
  try {
    // Try different approaches based on the platform
    if (process.platform === 'win32') {
      execSync(`netstat -ano | findstr :${port}`);
      return true;
    } else {
      execSync(`lsof -i:${port} -t`);
      return true;
    }
  } catch (e) {
    return false;
  }
}

// Function to kill processes on a port
function killProcessOnPort(port) {
  console.log(`Attempting to free port ${port}...`);
  try {
    if (process.platform === 'win32') {
      execSync(`for /f "tokens=5" %a in ('netstat -ano ^| findstr :${port}') do taskkill /f /pid %a`);
    } else {
      execSync(`lsof -i:${port} -t | xargs kill -9`);
    }
    console.log(`Port ${port} freed successfully`);
  } catch (e) {
    console.log(`Couldn't kill processes on port ${port}, but continuing anyway`);
  }
}

// Main function to start the server
function startDev() {
  try {
    // Check if the port is in use
    if (isPortInUse(PORT)) {
      console.log(`Port ${PORT} is in use, attempting to free it`);
      killProcessOnPort(PORT);
      // Wait a bit for the port to be released
      setTimeout(() => {
        console.log(`Starting Next.js development server on port ${PORT}...`);
        startNextDevServer();
      }, 1000);
    } else {
      console.log(`Starting Next.js development server on port ${PORT}...`);
      startNextDevServer();
    }
  } catch (error) {
    console.error('Error starting development server:', error);
    console.log('Attempting to start with npx...');
    startNextDevServer();
  }
}

// Function to start the Next.js dev server
function startNextDevServer() {
  try {
    // Try using npx to run Next.js
    console.log(`Running: npx next dev -p ${PORT}`);
    const nextProcess = spawn('npx', ['next', 'dev', '-p', PORT.toString()], {
      stdio: 'inherit',
      shell: true
    });
    
    nextProcess.on('error', (err) => {
      console.error('Failed to start Next.js dev server with npx:', err);
      try {
        // Fallback to direct execution if available
        console.log('Trying direct execution...');
        execSync(`next dev -p ${PORT}`, { stdio: 'inherit' });
      } catch (e) {
        console.error('All methods failed. Please check your Next.js installation.');
      }
    });
  } catch (error) {
    console.error('Failed to start Next.js dev server:', error);
  }
}

// Run the main function
startDev(); 