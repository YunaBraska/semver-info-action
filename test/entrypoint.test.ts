import {execFileSync} from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

test.each(['sub', '.', 'missing'])('reads only version.txt under work-dir "%s"', workDir => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'semver-info-'));
    try {
        const workspace = path.join(root, 'workspace');
        const project = workDir === 'sub' ? path.join(workspace, workDir) : workspace;
        const dir = path.join(project, 'module');
        fs.mkdirSync(dir, {recursive: true});
        fs.writeFileSync(path.join(workspace, 'version.txt.bak'), '8.0.0');
        fs.writeFileSync(path.join(dir, 'version.txt'), '1.2.3');
        if (workDir === 'sub') {
            fs.writeFileSync(path.join(workspace, 'version.txt'), '9.0.0');
        }

        const result = execFileSync(process.execPath, [path.join(__dirname, '../dist/index.js')], {
            cwd: root,
            encoding: 'utf8',
            env: {GITHUB_WORKSPACE: workspace, 'INPUT_WORK-DIR': workDir, 'INPUT_USE-VERSION-TXT': 'true'}
        });

        expect(result).toContain('"clean_semver_b": "1.2.3"');
    } finally {
        fs.rmSync(root, {recursive: true, force: true});
    }
});

test('importing the package does not update workspace badges', () => {
    const project = fs.mkdtempSync(path.join(os.tmpdir(), 'semver-import-'));
    try {
        const badge = '![c_clean_semver](https://img.shields.io/badge/version-old-red)';
        const readme = path.join(project, 'README.md');
        fs.writeFileSync(readme, badge);
        execFileSync(process.execPath, ['-e', 'require(process.argv[1])', path.join(__dirname, '../dist/index.js')], {
            cwd: project, env: {GITHUB_WORKSPACE: project, 'INPUT_SEMVER-A': '1.0.0'}
        });
        expect(fs.readFileSync(readme, 'utf8')).toBe(badge);
    } finally {
        fs.rmSync(project, {recursive: true, force: true});
    }
});
