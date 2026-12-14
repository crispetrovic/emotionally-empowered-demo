const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

// Paths
const OUTPUT_PATH = path.join(__dirname, 'public/favicon.ico');
const OUTPUT_PATH_PNG = path.join(__dirname, 'public/favicon.png');

// Create a favicon with light purple background and dark purple heart
async function createHeartFavicon() {
  try {
    // Create SVG with light purple background and dark purple heart
    // Using a slightly darker purple background (#f0e1ff) so it's more visibly purple
    const svgBuffer = Buffer.from(`
      <svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" fill="#f0e1ff"/>
        <!-- Heart shape - scaled up for better visibility -->
        <path d="M32 52 C32 52, 6 34, 6 18 C6 10, 13 6, 20 6 C25 6, 30 10, 32 14 C34 10, 39 6, 44 6 C51 6, 58 10, 58 18 C58 34, 32 52, 32 52 Z" 
              fill="#5923b5" stroke="none"/>
      </svg>
    `);
    
    // Create PNG version
    await sharp(svgBuffer)
      .resize(64, 64)
      .png()
      .toFile(OUTPUT_PATH_PNG);
    
    console.log(`Created larger heart favicon PNG: ${OUTPUT_PATH_PNG}`);
    
    // Copy to ICO as well
    fs.copyFileSync(OUTPUT_PATH_PNG, OUTPUT_PATH);
    console.log(`Copied to favicon.ico: ${OUTPUT_PATH}`);
    
    // Create favicon.svg
    fs.writeFileSync(path.join(__dirname, 'public/favicon.svg'), svgBuffer);
    console.log('Created favicon.svg');
  } catch (err) {
    console.error('Error creating favicon:', err);
  }
}

createHeartFavicon(); 