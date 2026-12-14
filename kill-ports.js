#!/usr/bin/env node
const { execSync } = require('child_process');

// Ports to check and kill
const PORTS = [3001, 3002];

for (const PORT of PORTS) {
  console.log(`\n=== Checking for processes using port ${PORT}... ===`);

  try {
    // For macOS and Linux
    if (process.platform === 'darwin' || process.platform === 'linux') {
      // Try multiple methods
      console.log(`Attempting multiple methods to free port ${PORT}...`);

      // Method 1: Standard lsof
      try {
        const pid = execSync(`lsof -i :${PORT} -t`).toString().trim();
        if (pid) {
          console.log(`Found process ${pid} using port ${PORT}, killing it...`);
          execSync(`kill -9 ${pid}`);
        }
      } catch (error) {
        console.log(`Method 1 failed: ${error.message}`);
      }

      // Method 2: pkill with node pattern
      try {
        console.log(`Trying pkill for node processes on port ${PORT}...`);
        execSync(`pkill -f "node.*${PORT}"`);
      } catch (error) {
        // This will fail if no matching processes, which is ok
        console.log(`Method 2 failed: ${error.message}`);
      }

      // Method 3: Force kill all node processes (more aggressive)
      if (process.env.FORCE_KILL_ALL_NODE === 'true') {
        try {
          console.log('AGGRESSIVE MODE: Killing all node processes...');
          execSync('pkill -9 node');
        } catch (error) {
          console.log(`Method 3 failed: ${error.message}`);
        }
      }
    } 
    // For Windows
    else if (process.platform === 'win32') {
      try {
        // Find and kill process on Windows
        const output = execSync(`netstat -ano | findstr :${PORT}`).toString();
        const match = output.match(/LISTENING\s+(\d+)/);
        
        if (match && match[1]) {
          const pid = match[1];
          console.log(`Found process ${pid} using port ${PORT}, killing it...`);
          execSync(`taskkill /F /PID ${pid}`);
        }
      } catch (error) {
        console.log(`Error on Windows: ${error.message}`);
      }
    } else {
      console.log(`Unsupported platform: ${process.platform}`);
    }
  } catch (error) {
    console.error(`Error for port ${PORT}:`, error.message);
  }
}

// Verify ports are free
for (const PORT of PORTS) {
  try {
    const server = require('net').createServer();
    server.listen(PORT, () => {
      console.log(`✅ Port ${PORT} is now available`);
      server.close();
    });
    
    server.on('error', () => {
      console.log(`❌ Port ${PORT} is still in use`);
    });
  } catch (error) {
    console.log(`Error checking port ${PORT}: ${error.message}`);
  }
} 