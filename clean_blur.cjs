const fs = require('fs');
const path = require('path');

const imgDir = '/Users/aaditpraveennath/Documents/PROJECTS/HACKING/CEGHACKATHON/alibi-ai/public/seasons/s2/img';
const blurFile = '/Users/aaditpraveennath/Documents/PROJECTS/HACKING/CEGHACKATHON/alibi-ai/public/blur.js';

let blurContent = fs.readFileSync(blurFile, 'utf8');

// Remove all s2 images from the blur content so we don't duplicate
const lines = blurContent.split('\n');
const cleanLines = lines.filter(line => !line.includes('"seasons/s2/img/'));

blurContent = cleanLines.join('\n');

const files = fs.readdirSync(imgDir).filter(f => f.endsWith('_blur.jpg'));
for (const file of files) {
  const baseName = file.replace('_blur.jpg', '.jpg');
  const buffer = fs.readFileSync(path.join(imgDir, file));
  const b64 = buffer.toString('base64');
  const dataUri = `data:image/jpeg;base64,${b64}`;
  
  // Create object entry
  const entry = `  "seasons/s2/img/${baseName}": "${dataUri}",\n`;
  
  // Insert before closing brace
  blurContent = blurContent.replace('};', entry + '};');
}

fs.writeFileSync(blurFile, blurContent);
console.log("Cleaned and updated blur.js");
