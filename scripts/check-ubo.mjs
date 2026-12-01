import fs from 'node:fs';

const files = process.argv.slice(2);
if (files.length === 0) {
    console.error('Usage: node scripts/check-ubo.mjs <file...>');
    process.exit(1);
}

let failed = false;

for (const file of files) {
    let fileFailed = false;
    const raw = fs.readFileSync(file, 'utf8');
    const allLines = raw.split(/\r?\n/);
    const kept = [];

    for (let i = 1; i < allLines.length; i++) {
        const line = allLines[i];
        if (/^\s*$/.test(line)) break;
        if (line.startsWith('#') || line.startsWith('// ')) continue;
        kept.push({ num: i + 1, text: line });
    }

    const joined = kept.map((l) => l.text).join('\n');
    const blockComments = [];
    const stripped = joined.replace(/\/\*.+?\*\//gs, (match, offset) => {
        const idx = joined.slice(0, offset).split('\n').length - 1;
        blockComments.push(kept[idx]);
        return '';
    });

    if (blockComments.length > 0) {
        fileFailed = true;
        for (const loc of blockComments) {
            console.error(`${file}:${loc.num}: stripped /*...*/ block: ${loc.text.trim()}`);
        }
    }

    try {
        new Function(`function zeta() {\n${stripped}\n}`);
    } catch (err) {
        fileFailed = true;
        console.error(`${file}: ${err.name}: ${err.message}`);
    }

    if (fileFailed) {
        failed = true;
    } else {
        console.log(`OK: ${file} (${kept.length} lines parsed)`);
    }
}

if (failed) {
    process.exit(1);
}
