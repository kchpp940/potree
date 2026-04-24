
const path = require('path');
const fs = require('fs');

const SHADER_DIR = path.join(__dirname, '../../src/materials/shaders');
const SHADERS_JS = path.join(__dirname, '../../build/shaders/shaders.js');

const SHADER_EXTENSIONS = ['.vs', '.fs'];

function parseArgs() {
    const args = {
        shaderDir: SHADER_DIR,
        shadersJs: SHADERS_JS
    };

    for (let i = 2; i < process.argv.length; i++) {
        const arg = process.argv[i];
        if (arg === '--shader-dir' && i + 1 < process.argv.length) {
            args.shaderDir = process.argv[++i];
        } else if (arg === '--shaders-js' && i + 1 < process.argv.length) {
            args.shadersJs = process.argv[++i];
        }
    }

    return args;
}

function getLatestShaderMtime(shaderDir) {
    let latestMtime = 0;

    if (!fs.existsSync(shaderDir)) {
        console.error(`Shader directory not found: ${shaderDir}`);
        return null;
    }

    const files = fs.readdirSync(shaderDir);
    
    for (const file of files) {
        const ext = path.extname(file);
        if (SHADER_EXTENSIONS.includes(ext)) {
            const filePath = path.join(shaderDir, file);
            const stats = fs.statSync(filePath);
            if (stats.mtimeMs > latestMtime) {
                latestMtime = stats.mtimeMs;
            }
        }
    }

    return latestMtime;
}

function getShadersJsMtime(shadersJs) {
    if (!fs.existsSync(shadersJs)) {
        return null;
    }
    const stats = fs.statSync(shadersJs);
    return stats.mtimeMs;
}

function formatTime(ms) {
    const date = new Date(ms);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

function checkShaders() {
    const args = parseArgs();
    const shaderDir = args.shaderDir;
    const shadersJs = args.shadersJs;

    console.log('🔍 Checking shader files...\n');

    const latestShaderMtime = getLatestShaderMtime(shaderDir);
    const shadersJsMtime = getShadersJsMtime(shadersJs);

    if (latestShaderMtime === null) {
        console.error('❌ Failed to check shader files');
        process.exit(1);
    }

    if (shadersJsMtime === null) {
        console.log('⚠️  build/shaders/shaders.js does not exist.');
        console.log('   Please run: npm run build  or  gulp shaders\n');
        process.exit(1);
    }

    const shaderFiles = fs.readdirSync(shaderDir)
        .filter(f => SHADER_EXTENSIONS.includes(path.extname(f)));

    console.log(`📁 Found ${shaderFiles.length} shader files in src/materials/shaders/`);
    
    const outdatedFiles = [];
    for (const file of shaderFiles) {
        const filePath = path.join(shaderDir, file);
        const stats = fs.statSync(filePath);
        if (stats.mtimeMs > shadersJsMtime) {
            outdatedFiles.push({
                name: file,
                mtime: stats.mtimeMs
            });
        }
    }

    if (outdatedFiles.length === 0) {
        console.log('✅ All shader files are up-to-date.');
        console.log(`   shaders.js last modified: ${formatTime(shadersJsMtime)}`);
        process.exit(0);
    } else {
        console.log(`\n❌ ${outdatedFiles.length} shader file(s) are newer than shaders.js!`);
        console.log(`   shaders.js last modified: ${formatTime(shadersJsMtime)}`);
        console.log('\n   Outdated files:');
        for (const f of outdatedFiles) {
            console.log(`   - ${f.name} (modified: ${formatTime(f.mtime)})`);
        }
        console.log('\n💡 Please run one of the following commands to regenerate shaders.js:');
        console.log('   - npm run build');
        console.log('   - gulp shaders');
        console.log('');
        process.exit(1);
    }
}

checkShaders();
