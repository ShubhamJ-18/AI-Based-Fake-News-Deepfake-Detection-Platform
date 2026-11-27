const path = require('path');
const { execSync } = require('child_process');

console.log('[*] Verifying sqlite3 native module...');
const sqlite3 = require('sqlite3');
console.log('[+] SQLite module loaded successfully');

const binaryPath = path.join(__dirname, '..', 'node_modules', 'sqlite3', 'build', 'Release', 'node_sqlite3.node');

if (process.platform === 'linux') {
  console.log('[*] Inspecting Linux shared library dependencies (ldd)...');
  try {
    const lddOut = execSync(`ldd "${binaryPath}"`, { encoding: 'utf8' });
    console.log(lddOut.trim());
  } catch (err) {
    console.warn('[!] ldd check warning:', err.message);
  }

  console.log('[*] Inspecting GLIBC symbol requirements (readelf -V)...');
  try {
    const readelfOut = execSync(`readelf -V "${binaryPath}"`, { encoding: 'utf8' });
    const glibcVersions = [...new Set(readelfOut.match(/GLIBC_\d+\.\d+/g) || [])].sort();
    console.log('[+] Required GLIBC versions:', glibcVersions.join(', ') || 'None');
    if (glibcVersions.includes('GLIBC_2.38')) {
      console.error('[x] FATAL: Compiled binary still requires GLIBC_2.38!');
      process.exit(1);
    }
  } catch (err) {
    console.warn('[!] readelf check warning:', err.message);
  }
}

console.log('[*] Running SQLite CREATE / INSERT / SELECT / DELETE verification...');
const db = new sqlite3.Database(':memory:');
db.serialize(() => {
  db.run('CREATE TABLE verify_test (id INTEGER PRIMARY KEY, label TEXT)', (err) => {
    if (err) { console.error(err); process.exit(1); }
  });
  db.run('INSERT INTO verify_test (id, label) VALUES (1, ?)', ['trustshield_ok'], (err) => {
    if (err) { console.error(err); process.exit(1); }
  });
  db.get('SELECT label FROM verify_test WHERE id = 1', (err, row) => {
    if (err || !row || row.label !== 'trustshield_ok') {
      console.error('[x] SQLite SELECT verification failed:', err || row);
      process.exit(1);
    }
    console.log('[+] SQLite SELECT verified:', row);
  });
  db.run('DELETE FROM verify_test WHERE id = 1', (err) => {
    if (err) { console.error(err); process.exit(1); }
    console.log('[+] SQLite DELETE verified.');
  });
});
db.close((err) => {
  if (err) { console.error(err); process.exit(1); }
  console.log('[+] SQLite build-time verification passed!');
});
