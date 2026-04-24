
const assert = require('assert');
const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const CHECK_SHADERS_PATH = path.join(__dirname, 'check_shaders.js');

function createTempDir(prefix = 'check_shaders_test_') {
    return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function removeDir(dirPath) {
    if (fs.existsSync(dirPath)) {
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            const filePath = path.join(dirPath, file);
            if (fs.statSync(filePath).isDirectory()) {
                removeDir(filePath);
            } else {
                fs.unlinkSync(filePath);
            }
        }
        fs.rmdirSync(dirPath);
    }
}

function createFile(filePath, content = '', mtimeMs = null) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, content);
    
    if (mtimeMs !== null) {
        const atime = new Date();
        const mtime = new Date(mtimeMs);
        fs.utimesSync(filePath, atime, mtime);
    }
}

function runCheckShaders(shaderDir, shadersJs) {
    try {
        const output = execSync(
            `node ${CHECK_SHADERS_PATH} --shader-dir "${shaderDir}" --shaders-js "${shadersJs}"`, 
            { 
                encoding: 'utf8',
                stdio: ['pipe', 'pipe', 'pipe']
            }
        );
        return { exitCode: 0, output };
    } catch (error) {
        return { 
            exitCode: error.status, 
            output: error.stdout + error.stderr 
        };
    }
}

console.log('🧪 Running check_shaders.js tests...\n');

let tempDir = null;

try {
    console.log('📋 Test 1: All shaders are up-to-date');
    {
        tempDir = createTempDir();
        const shaderDir = path.join(tempDir, 'shaders');
        const shadersJs = path.join(tempDir, 'build', 'shaders.js');
        
        const baseTime = Date.now() - 100000;
        
        createFile(path.join(shaderDir, 'test1.vs'), '// vertex shader', baseTime);
        createFile(path.join(shaderDir, 'test1.fs'), '// fragment shader', baseTime);
        
        createFile(shadersJs, '// shaders.js', baseTime + 10000);
        
        const result = runCheckShaders(shaderDir, shadersJs);
        assert.strictEqual(result.exitCode, 0, 
            `Expected exit code 0, but got ${result.exitCode}. Output: ${result.output}`);
        assert.ok(result.output.includes('All shader files are up-to-date'), 
            `Expected output to contain 'All shader files are up-to-date', but got: ${result.output}`);
        console.log('✅ Test 1 passed: All shaders are up-to-date\n');
        
        removeDir(tempDir);
        tempDir = null;
    }

    console.log('📋 Test 2: shaders.js does not exist');
    {
        tempDir = createTempDir();
        const shaderDir = path.join(tempDir, 'shaders');
        const shadersJs = path.join(tempDir, 'build', 'shaders.js');
        
        const baseTime = Date.now() - 100000;
        
        createFile(path.join(shaderDir, 'test1.vs'), '// vertex shader', baseTime);
        createFile(path.join(shaderDir, 'test1.fs'), '// fragment shader', baseTime);
        
        const result = runCheckShaders(shaderDir, shadersJs);
        assert.strictEqual(result.exitCode, 1, 
            `Expected exit code 1, but got ${result.exitCode}. Output: ${result.output}`);
        assert.ok(result.output.includes('does not exist'), 
            `Expected output to contain 'does not exist', but got: ${result.output}`);
        console.log('✅ Test 2 passed: shaders.js does not exist\n');
        
        removeDir(tempDir);
        tempDir = null;
    }

    console.log('📋 Test 3: A shader file is newer than shaders.js');
    {
        tempDir = createTempDir();
        const shaderDir = path.join(tempDir, 'shaders');
        const shadersJs = path.join(tempDir, 'build', 'shaders.js');
        
        const baseTime = Date.now() - 100000;
        
        createFile(path.join(shaderDir, 'test1.vs'), '// vertex shader', baseTime);
        createFile(path.join(shaderDir, 'test1.fs'), '// fragment shader', baseTime);
        
        createFile(shadersJs, '// shaders.js', baseTime + 10000);
        
        createFile(path.join(shaderDir, 'updated.vs'), '// updated vertex shader', baseTime + 20000);
        
        const result = runCheckShaders(shaderDir, shadersJs);
        assert.strictEqual(result.exitCode, 1, 
            `Expected exit code 1, but got ${result.exitCode}. Output: ${result.output}`);
        assert.ok(result.output.includes('shader file(s) are newer than shaders.js'), 
            `Expected output to contain 'shader file(s) are newer than shaders.js', but got: ${result.output}`);
        assert.ok(result.output.includes('updated.vs'), 
            `Expected output to contain 'updated.vs', but got: ${result.output}`);
        console.log('✅ Test 3 passed: A shader file is newer than shaders.js\n');
        
        removeDir(tempDir);
        tempDir = null;
    }

    console.log('🎉 All tests passed!');
} catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
} finally {
    if (tempDir) {
        removeDir(tempDir);
    }
}
