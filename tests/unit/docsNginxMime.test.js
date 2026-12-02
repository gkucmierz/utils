import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '../..');

describe('docs-utils.7u.pl production Nginx & Docker ES module serving', () => {
  it('configures Nginx to serve .mjs ES modules as application/javascript (never application/octet-stream)', () => {
    const nginxPath = path.join(ROOT_DIR, 'nginx.conf');
    const dockerfilePath = path.join(ROOT_DIR, 'Dockerfile');
    assert.equal(fs.existsSync(nginxPath), true, 'utils/nginx.conf must exist');

    const nginx = fs.readFileSync(nginxPath, 'utf8');
    const dockerfile = fs.readFileSync(dockerfilePath, 'utf8');

    assert.match(nginx, /location\s+~\*\s+\\\.mjs\$/, 'nginx.conf must define an explicit .mjs location block');
    assert.match(nginx, /application\/javascript/, 'nginx.conf must serve .mjs with application/javascript MIME type');
    assert.match(nginx, /try_files\s+\$uri\s+=404;/, '.mjs assets must 404 when missing instead of serving HTML');
    assert.match(nginx, /try_files\s+\$uri\s+\$uri\/\s+\/index\.html;/, 'SPA visual docs sub-routes must fall back to /index.html');
    assert.match(dockerfile, /COPY\s+nginx\.conf\s+\/etc\/nginx\/conf\.d\/default\.conf/, 'Dockerfile must copy nginx.conf into Nginx image');
  });

  it('fetches private ci-workflows via Gitea Packages tarball instead of unauthenticated cross-repo git clone', () => {
    const deployPath = path.join(ROOT_DIR, '.gitea', 'workflows', 'deploy.yml');
    const gitignore = fs.readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf8');
    const dockerignore = fs.readFileSync(path.join(ROOT_DIR, '.dockerignore'), 'utf8');
    const deployYml = fs.readFileSync(deployPath, 'utf8');

    assert.doesNotMatch(deployYml, /uses:\s*gkucmierz\/ci-workflows\//, 'deploy.yml must not call private ci-workflows via direct cross-repo uses:');
    assert.match(deployYml, /\.gitea\/ci-workflows\/oss-sanitize-gate/, 'deploy.yml must invoke unpacked oss-sanitize-gate');
    assert.match(deployYml, /\.gitea\/ci-workflows\/publish-npm-dual/, 'deploy.yml must invoke unpacked publish-npm-dual');
    assert.match(deployYml, /\.gitea\/ci-workflows\/zero-downtime-swap/, 'deploy.yml must invoke unpacked zero-downtime-swap');
    assert.match(gitignore, /\.gitea\/ci-workflows/, '.gitignore must exclude unpacked .gitea/ci-workflows');
    assert.match(dockerignore, /^\.gitea$/m, '.dockerignore must exclude .gitea from Docker context');
  });
});
