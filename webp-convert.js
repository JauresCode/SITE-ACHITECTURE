const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

async function main() {
  console.log("Installing sharp dynamically...");
  try {
    execSync('npm install sharp --no-save', { stdio: 'inherit' });
    console.log("sharp installed successfully.");
  } catch (err) {
    console.error("Failed to install sharp: ", err.message);
    process.exit(1);
  }

  const sharp = require('sharp');
  
  const srcDirs = ['sequence 1', 'sequence 2', 'sequence 3'];
  const destDirs = ['public/sequence-1', 'public/sequence-2', 'public/sequence-3'];

  for (let i = 0; i < srcDirs.length; i++) {
    const srcDir = path.join(__dirname, srcDirs[i]);
    const destDir = path.join(__dirname, destDirs[i]);

    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const files = fs.readdirSync(srcDir)
      .filter(f => f.endsWith('.jpg') || f.endsWith('.jpeg'))
      .sort((a, b) => {
        const numA = parseInt(a.match(/\d+/)[0], 10);
        const numB = parseInt(b.match(/\d+/)[0], 10);
        return numA - numB;
      });

    console.log(`Converting ${files.length} files from "${srcDirs[i]}" to "${destDirs[i]}"...`);

    for (let j = 0; j < files.length; j++) {
      const file = files[j];
      const srcPath = path.join(srcDir, file);
      // Format as frame_000.webp to frame_119.webp
      const destName = `frame_${String(j).padStart(3, '0')}.webp`;
      const destPath = path.join(destDir, destName);

      await sharp(srcPath)
        .webp({ quality: 85 })
        .toFile(destPath);
    }
    console.log(`Finished converting "${srcDirs[i]}"`);
  }
  console.log("All sequences converted successfully to WebP.");
}

main().catch(err => {
  console.error("Error in conversion script: ", err);
  process.exit(1);
});
