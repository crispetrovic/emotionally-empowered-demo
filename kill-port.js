#!/usr/bin/env node
const { execSync } = require('child_process');

// Port to check and kill
const PORT = 3001;

console.log(`Checking for processes using port ${PORT}...`);

try {
  // For macOS and Linux
  if (process.platform === 'darwin' || process.platform === 'linux') {
    try {
      // Try multiple commands to find and kill the process
      console.log(`Trying multiple methods to kill processes on port ${PORT}...`);
      
      // Method 1: Find the process ID using lsof
      try {
        const pid = execSync(`lsof -i :${PORT} -t`).toString().trim();
        if (pid) {
          console.log(`Found process ${pid} using port ${PORT}. Killing it...`);
          execSync(`kill -9 ${pid}`);
          console.log(`Killed process ${pid}`);
        }
      } catch (e) {
        console.log(`Method 1 failed: ${e.message}`);
      }
      
      // Method 2: More aggressive approach with pkill
      try {
        console.log(`Trying pkill for node processes on port ${PORT}...`);
        execSync(`pkill -f "node.*${PORT}"`);
        console.log(`Attempted pkill method`);
      } catch (e) {
        // pkill returns non-zero if no processes matched, which is fine
        console.log(`Method 2 info: ${e.message}`);
      }
      
      // Method 3: Find any Next.js dev server processes
      try {
        console.log(`Trying to kill any Next.js processes...`);
        execSync(`pkill -f "next dev"`);
        console.log(`Attempted to kill Next.js processes`);
      } catch (e) {
        console.log(`Method 3 info: ${e.message}`);
      }
      
      // Final check to make sure the port is actually free
      try {
        execSync(`lsof -i :${PORT} -t`).toString().trim();
        console.log(`WARNING: Port ${PORT} still appears to be in use!`);
      } catch (e) {
        console.log(`SUCCESS: Port ${PORT} is now free`);
      }
    } catch (error) {
      console.log(`Error finding process: ${error.message}`);
    }
  } 
  // For Windows
  else if (process.platform === 'win32') {
    try {
      // Find the process ID using the port
      const output = execSync(`netstat -ano | findstr :${PORT}`).toString();
      const match = output.match(/LISTENING\s+(\d+)/);
      
      if (match && match[1]) {
        const pid = match[1];
        console.log(`Found process ${pid} using port ${PORT}. Killing it...`);
        execSync(`taskkill /F /PID ${pid}`);
        console.log(`Successfully killed process ${pid}`);
      } else {
        console.log(`No process found using port ${PORT}`);
      }
    } catch (error) {
      console.log(`Error: ${error.message}`);
    }
  } else {
    console.log(`Unsupported platform: ${process.platform}`);
  }
} catch (error) {
  console.error('Error:', error.message);
} 

// This is crucial: add a small delay to ensure the port is fully released
console.log(`Waiting 1 second for port ${PORT} to be fully released...`);
setTimeout(() => {
  console.log(`Done waiting. Port ${PORT} should be available now.`);
}, 1000); 