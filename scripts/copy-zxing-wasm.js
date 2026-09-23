const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const source = path.join(
  root,
  'node_modules',
  'zxing-wasm',
  'dist',
  'reader',
  'zxing_reader.wasm'
);
const targetDir = path.join(root, 'public', 'wasm');
const target = path.join(targetDir, 'zxing_reader.wasm');

if (!fs.existsSync(source)) {
  console.error(`zxing_reader.wasm not found at ${source}`);
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });
fs.copyFileSync(source, target);
console.log(`Copied zxing_reader.wasm to ${path.relative(root, target)}`);
