const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const toIco = require('to-ico');

// Paths
const SVG_PATH = path.join(__dirname, 'public/images/ee-logo.svg');
const OUTPUT_PATH_192 = path.join(__dirname, 'public/favicon/android-chrome-192x192.png');
const OUTPUT_PATH_512 = path.join(__dirname, 'public/favicon/android-chrome-512x512.png');
const OUTPUT_PATH_ICO = path.join(__dirname, 'public/favicon.ico');

// Check if input file exists
if (!fs.existsSync(SVG_PATH)) {
  console.error(`Source file does not exist: ${SVG_PATH}`);
  process.exit(1);
}

// Create output directory if it doesn't exist
const outputDir = path.dirname(OUTPUT_PATH_192);
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Read the SVG file
const svgBuffer = fs.readFileSync(SVG_PATH);

// For favicon.ico generation
let png128Buffer;
let png64Buffer;
let png32Buffer;
let png16Buffer;

// Convert to PNG with 192x192 size
sharp(svgBuffer)
  .resize(192, 192)
  .png()
  .toFile(OUTPUT_PATH_192)
  .then(() => {
    console.log(`Successfully created: ${OUTPUT_PATH_192}`);
    
    // Convert to PNG with 512x512 size
    return sharp(svgBuffer)
      .resize(512, 512)
      .png()
      .toFile(OUTPUT_PATH_512);
  })
  .then(() => {
    console.log(`Successfully created: ${OUTPUT_PATH_512}`);
    
    // Generate 128x128 PNG buffer for favicon (largest size)
    return sharp(svgBuffer)
      .resize(128, 128)
      .png()
      .toBuffer();
  })
  .then((buffer) => {
    png128Buffer = buffer;
    
    // Generate 64x64 PNG buffer for favicon
    return sharp(svgBuffer)
      .resize(64, 64)
      .png()
      .toBuffer();
  })
  .then((buffer) => {
    png64Buffer = buffer;
    
    // Generate 32x32 PNG buffer for favicon
    return sharp(svgBuffer)
      .resize(32, 32)
      .png()
      .toBuffer();
  })
  .then((buffer) => {
    png32Buffer = buffer;
    
    // Generate 16x16 PNG buffer for favicon
    return sharp(svgBuffer)
      .resize(16, 16)
      .png()
      .toBuffer();
  })
  .then((buffer) => {
    png16Buffer = buffer;
    
    // Convert PNG buffers to ICO (including multiple sizes for better scaling)
    return toIco([png128Buffer, png64Buffer, png32Buffer, png16Buffer]);
  })
  .then((icoBuffer) => {
    // Write ICO file
    fs.writeFileSync(OUTPUT_PATH_ICO, icoBuffer);
    console.log(`Successfully created: ${OUTPUT_PATH_ICO}`);
    
    // Also save a copy of the SVG to the favicon directory for completeness
    fs.copyFileSync(SVG_PATH, path.join(__dirname, 'public/favicon/favicon.svg'));
    console.log(`Successfully copied SVG to favicon directory`);
  })
  .catch(err => {
    console.error('Error converting SVG to PNG/ICO:', err);
  }); 