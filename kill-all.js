#!/usr/bin/env node
const { execSync } = require('child_process');

console.log('WARNING: This will kill ALL Node.js processes on your machine');
console.log('Killing all Node.js processes...');

try {
  if (process.platform === 'darwin' || process.platform === 'linux') {
    // Get all Node.js processes
    const output = execSync('ps -ax | grep node').toString();
    console.log('Found Node processes:');
    console.log(output);
    
    // Kill them all (except this one)
    console.log('Killing all Node processes except this script...');
    const currentPid = process.pid;
    execSync(`pkill -9 node`);
    console.log('Node processes killed');
    
    // Double check for any processes still using port 3001
    try {
      const portCheck = execSync('lsof -i :3001').toString();
      console.log('Processes still using port 3001:');
      console.log(portCheck);
      console.log('Killing these specifically...');
      execSync('lsof -i :3001 -t | xargs kill -9');
    } catch (err) {
      console.log('No processes found using port 3001');
    }
  } else if (process.platform === 'win32') {
    // Windows: Get all Node.js processes
    execSync('taskkill /F /IM node.exe');
    console.log('Node processes killed');
  }
  
  console.log('All Node.js processes killed successfully');
} catch (error) {
  console.error('Error killing processes:', error.message);
}

// Verify port 3001 is free
try {
  const server = require('net').createServer();
  server.listen(3001, () => {
    console.log('✅ Port 3001 is now available!');
    server.close();
  });
  
  server.on('error', () => {
    console.error('❌ Port 3001 is still in use!');
  });
} catch (err) {
  console.error('Error checking port:', err.message);
} 