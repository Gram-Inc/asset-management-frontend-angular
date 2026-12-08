const { spawnSync } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const project = process.env.CLOUDFLARE_PAGES_PROJECT || 'ownure';
const output = 'dist/asset-management-frontend-angular';
const api = (process.env.API_BASE_URL || '').trim().replace(/\/$/, '');

if (!api) {
  console.error('Set API_BASE_URL to the Render API origin, with no trailing slash.');
  console.error('Example: API_BASE_URL=https://lunar-api-typf.onrender.com npm run deploy');
  process.exit(1);
}

const env = { ...process.env, API_BASE_URL: api };
const build = spawnSync('npm', ['run', 'build'], {
  cwd: root,
  env,
  stdio: 'inherit',
});
if (build.status !== 0) process.exit(build.status || 1);

const whoami = spawnSync('npx', ['wrangler', 'whoami'], {
  cwd: root,
  stdio: 'inherit',
});
if (whoami.status !== 0) {
  console.error('Sign in to Cloudflare first: npx wrangler login');
  process.exit(whoami.status || 1);
}

const listed = spawnSync('npx', ['wrangler', 'pages', 'project', 'list'], {
  cwd: root,
  encoding: 'utf8',
});
const projectList = listed.stdout || '';

function projectExists(name) {
  return projectList.split('\n').some((line) => {
    const cell = line.split('│')[1];
    return cell && cell.trim() === name;
  });
}

function ensureProject(name) {
  if (projectExists(name)) return;
  const created = spawnSync(
    'npx',
    ['wrangler', 'pages', 'project', 'create', name, '--production-branch', 'master'],
    { cwd: root, stdio: 'inherit' },
  );
  if (created.status !== 0) process.exit(created.status || 1);
}

function publish(name) {
  const deploy = spawnSync(
    'npx',
    [
      'wrangler',
      'pages',
      'deploy',
      output,
      '--project-name',
      name,
      '--commit-dirty',
    ],
    { cwd: root, stdio: 'inherit' },
  );
  if (deploy.status !== 0) process.exit(deploy.status || 1);
  console.log(`Pages project: ${name}`);
}

ensureProject(project);
publish(project);

// Custom domains (app.ownure.com, lunar.satyamev.com) are attached to the
// original Pages project. Cloudflare does not rename a Pages project, so the
// same build is published there as well.
const liveProject = 'lunar';
if (project !== liveProject) {
  ensureProject(liveProject);
  publish(liveProject);
}

console.log(`API used for this build: ${api}`);
console.log('On Render, CORS_ORIGIN must include this site, for example:');
console.log('https://app.ownure.com,https://lunar.satyamev.com,https://lunar-33o.pages.dev,https://*.lunar-33o.pages.dev');
