#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as readline from 'node:readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCAFFOLD = join(__dirname, '..', 'scaffold');
const CWD = process.cwd();
const IS_TTY = process.stdin.isTTY;

// ─── UI helpers ───────────────────────────────────────────────────────

// When stdin is a TTY, use readline for interactive prompts.
// When piped (non-TTY), read answers line-by-line from stdin.

const rl = IS_TTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
const stdinLines = [];
let stdinDone = false;

if (!IS_TTY) {
  process.stdin.setEncoding('utf-8');
  process.stdin.on('data', chunk => {
    const lines = chunk.split('\n');
    // The last element might be incomplete; handle on 'end'
    stdinLines.push(...lines.slice(0, -1));
    stdinLines.push(lines[lines.length - 1]);
  });
  process.stdin.on('end', () => { stdinDone = true; });
}

async function readLineNonTTY() {
  // Wait for at least one line to be available
  while (stdinLines.length === 0 && !stdinDone) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  return (stdinLines.shift() || '').trim();
}

const q = IS_TTY
  ? (prompt, def) => new Promise(resolve => {
      rl.question(def ? `${prompt} [${def}]: ` : `${prompt}: `, a => resolve(a.trim() || def || ''));
    })
  : async (_prompt, def) => {
      const answer = await readLineNonTTY();
      return answer || def || '';
    };

function header(title) {
  console.log(`\n  ${title}`);
  console.log('  ' + '─'.repeat(title.length));
}

function done(msg) {
  console.log(`\n  ✅ ${msg}`);
}

function warn(msg) {
  console.log(`  ⚠️  ${msg}`);
}

// ─── Detection ─────────────────────────────────────────────────────────

function detectExisting() {
  const composerJson = join(CWD, 'composer.json');
  if (!existsSync(composerJson)) return null;

  try {
    const composer = JSON.parse(readFileSync(composerJson, 'utf-8'));
    const deps = { ...composer.require, ...composer['require-dev'] };
    let framework = null;

    if (deps['symfony/framework-bundle']) framework = 'symfony';
    else if (deps['laravel/framework']) framework = 'laravel';
    else if (deps['slim/slim']) framework = 'slim';

    return {
      framework,
      testsDir: existsSync(join(CWD, 'tests')) ? 'tests' : null,
      srcDir: existsSync(join(CWD, 'src')) ? 'src' : (existsSync(join(CWD, 'app')) ? 'app' : 'src'),
      hasClaudeMd: existsSync(join(CWD, 'CLAUDE.md')),
      hasSkills: existsSync(join(CWD, '.claude', 'skills')),
      hasKnowledge: existsSync(join(CWD, '.claude', 'knowledge')),
    };
  } catch {
    return null;
  }
}

// ─── Template filling ──────────────────────────────────────────────────

function fillTemplate(content, vars) {
  let result = content;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, value);
  }
  return result;
}

function copyAndFill(srcDir, destDir, vars, merge = false) {
  if (!existsSync(srcDir)) return;

  const entries = readdirSync(srcDir);
  for (const entry of entries) {
    const src = join(srcDir, entry);
    const dest = join(destDir, entry);
    const isDir = statSync(src).isDirectory();

    if (isDir) {
      mkdirSync(dest, { recursive: true });
      copyAndFill(src, dest, vars, merge);
      continue;
    }

    // Determine target filename: strip .template suffix
    let destFile = dest;
    if (dest.endsWith('.template')) {
      destFile = dest.replace(/\.template$/, '');
    }

    // Merge mode: skip if already exists
    if (merge && existsSync(destFile)) {
      continue;
    }

    // Read, fill, write
    mkdirSync(dirname(destFile), { recursive: true });
    let content = readFileSync(src, 'utf-8');
    content = fillTemplate(content, vars);
    writeFileSync(destFile, content, 'utf-8');
  }
}

// ─── Settings merge ────────────────────────────────────────────────────

function mergeSettings(targetDir) {
  const settingsPath = join(targetDir, '.claude', 'settings.json');
  const localPath = join(targetDir, '.claude', 'settings.local.json');

  // If no settings file at all, copy from scaffold
  if (!existsSync(settingsPath) && !existsSync(localPath)) return;

  // Settings merging is complex; for now, warn user and keep existing
  warn('已有 settings.json — 权限和 hooks 未自动合并。');
  warn('请手动对比 scaffold 中的 .claude/settings.json.template 并合并需要的条目。');
}

// ─── Command maps ──────────────────────────────────────────────────────

const FRAMEWORK_DEFAULTS = {
  symfony: {
    devServer: 'php -S localhost:8000 -t public/',
    consoleCmd: 'php bin/console',
    runPrefix: 'cd app/',
    testCmd: 'php bin/phpunit',
    formatCmd: 'vendor/bin/php-cs-fixer fix --allow-unsupported-php-version true',
    staticAnalysis: 'vendor/bin/phpstan analyze',
    installCmd: 'composer install',
    lintCmd: 'php -l',
    architecture: `Symfony microkernel with FrameworkBundle, DoctrineBundle (ORM).

- **Routing**: #[Route] attributes — config/routes.yaml maps App\\Controller\\ → ../src/Controller/
- **DI**: autowiring enabled; every class under src/ is a service automatically
- **PHPStan**: level 6 with phpstan/phpstan-symfony and phpstan/phpstan-doctrine`,
  },
  laravel: {
    devServer: 'php artisan serve',
    consoleCmd: 'php artisan',
    runPrefix: '',
    testCmd: 'php artisan test',
    formatCmd: 'vendor/bin/pint',
    staticAnalysis: 'vendor/bin/phpstan analyze',
    installCmd: 'composer install',
    lintCmd: 'php -l',
    architecture: `Laravel with Eloquent ORM, Blade templating, and built-in authentication.

- **Routing**: routes/api.php for API routes, routes/web.php for web routes
- **DI**: automatic dependency injection via service container
- **PHPStan**: level 6 with larastan/larastan`,
  },
  slim: {
    devServer: 'php -S localhost:8000 -t public/',
    consoleCmd: 'php bin/console',
    runPrefix: '',
    testCmd: 'vendor/bin/phpunit',
    formatCmd: 'vendor/bin/php-cs-fixer fix',
    staticAnalysis: 'vendor/bin/phpstan analyze',
    installCmd: 'composer install',
    lintCmd: 'php -l',
    architecture: `Slim 4 micro-framework with PHP-DI for dependency injection.

- **Routing**: Route definitions in config/routes.php
- **DI**: PHP-DI with autowiring
- **PHPStan**: level 6`,
  },
  none: {
    devServer: 'php -S localhost:8000 -t public/',
    consoleCmd: '',
    runPrefix: '',
    testCmd: 'vendor/bin/phpunit',
    formatCmd: 'vendor/bin/php-cs-fixer fix',
    staticAnalysis: 'vendor/bin/phpstan analyze',
    installCmd: 'composer install',
    lintCmd: 'php -l',
    architecture: `Plain PHP with Composer autoloading. No framework.

- **Routing**: Custom front controller in public/index.php
- **DI**: Manual constructor injection, no container
- **PHPStan**: level 6`,
  },
};

function frameworkAdapter(fw) {
  if (fw === 'symfony') return 'symfony';
  if (fw === 'laravel') return null; // future adapter
  return null;
}

// ─── Main ──────────────────────────────────────────────────────────────

async function main() {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║   🛠  create-harness-php v1.0.0          ║
  ║   Claude Code harness for PHP projects   ║
  ╚══════════════════════════════════════════╝
  `);

  const existing = detectExisting();

  // ── Mode detection ──
  let mode = 'new';
  let adoptLevel = null;

  if (existing) {
    header('Existing project detected');
    console.log(`  Framework: ${existing.framework || 'none'}`);
    console.log(`  Source dir: ${existing.srcDir}`);
    if (existing.hasClaudeMd) console.log(`  CLAUDE.md: exists`);
    if (existing.hasSkills) console.log(`  Skills: exist`);

    const ans = await q('\n  New project mode or incremental adoption?', 'incremental');
    if (ans.startsWith('new') || ans.startsWith('n')) {
      mode = 'new';
    } else {
      mode = 'adopt';
      if (!existing.hasClaudeMd) {
        adoptLevel = 'L3';
      } else if (!existing.hasSkills) {
        adoptLevel = 'L2';
      } else {
        console.log('\n  Adoption levels:');
        console.log('    L1 (minimal)  — knowledge base + quality gate only');
        console.log('    L2 (standard) — L1 + all skills');
        console.log('    L3 (full)     — overwrite CLAUDE.md with template');
        const lv = await q('\n  Choose adoption level', 'L2');
        adoptLevel = lv.toUpperCase().startsWith('L') ? lv.toUpperCase() : 'L2';
      }
    }
  }

  // ── Questions ──
  header('Tech stack');

  let fw;
  if (existing?.framework) {
    console.log(`  Framework detected: ${existing.framework}`);
    fw = existing.framework;
  } else {
    fw = await q('  Framework (symfony / laravel / slim / none)', 'symfony');
  }

  const def = FRAMEWORK_DEFAULTS[fw] || FRAMEWORK_DEFAULTS.none;

  let srcDir;
  if (mode === 'adopt' && existing?.srcDir) {
    srcDir = existing.srcDir;
  } else {
    srcDir = await q('  Source directory', fw === 'laravel' ? 'app/' : 'src/');
  }

  const langVersion = await q('  PHP version', 'PHP 8.2+');
  const devServer = await q('  Dev server command', def.devServer);
  const testCmd = await q('  Test command', def.testCmd);
  const formatCmd = await q('  Formatter command', def.formatCmd);
  const saCmd = await q('  Static analysis command', def.staticAnalysis);
  const installCmd = await q('  Install command', def.installCmd);
  const consoleCmd = await q('  Console command', def.consoleCmd || '(none)');
  const runPrefix = await q('  Working directory prefix', fw === 'symfony' ? 'cd app/' : '');
  const proxy = await q('  HTTP proxy (blank for none)', '');
  const lintCmd = await q('  Syntax check command', def.lintCmd);

  // ── Confirmation ──
  const vars = {
    LANG_VERSION: langVersion,
    FRAMEWORK: fw === 'none' ? '无框架' : fw.charAt(0).toUpperCase() + fw.slice(1),
    SRC_DIR: srcDir,
    RUN_PREFIX: runPrefix,
    DEV_SERVER_CMD: devServer,
    TEST_CMD: testCmd,
    FORMAT_CMD: formatCmd,
    STATIC_ANALYSIS_CMD: saCmd,
    INSTALL_CMD: installCmd,
    CONSOLE_CMD: consoleCmd === '(none)' ? '' : consoleCmd,
    PROXY_ENV: proxy ? `${proxy}` : '',
    LINT_CMD: lintCmd,
    ARCHITECTURE_OVERVIEW: def.architecture,
    FRAMEWORK_VERIFICATION_SECTION: frameworkAdapter(fw)
      ? `Framework-specific verification patterns: \`.claude/knowledge/verification-cheatsheet.md\``
      : '',
  };

  header('Summary');
  for (const [k, v] of Object.entries(vars)) {
    if (v) console.log(`  ${k}: ${v}`);
  }
  console.log(`  Mode: ${mode}${adoptLevel ? ` (${adoptLevel})` : ''}`);

  const ok = await q('\n  Proceed with these settings?', 'Y');
  if (!ok.toLowerCase().startsWith('y')) {
    console.log('  Aborted.\n');
    process.exit(0);
  }

  // ── Execute ──
  console.log('');
  const target = CWD;
  const scaffoldDir = SCAFFOLD;

  // Determine what to copy based on mode
  if (mode === 'adopt') {
    // L1: knowledge only
    console.log('  Copying knowledge base...');
    copyAndFill(join(scaffoldDir, '.claude', 'knowledge'), join(target, '.claude', 'knowledge'), vars, false);

    // Adapter
    const adapterName = frameworkAdapter(fw);
    if (adapterName) {
      const adapterSrc = join(scaffoldDir, '.claude', 'adapters', adapterName);
      if (existsSync(adapterSrc)) {
        console.log(`  Copying ${adapterName} adapter...`);
        copyAndFill(adapterSrc, join(target, '.claude', 'adapters', adapterName), vars, false);
      }
    }

    if (adoptLevel === 'L2' || adoptLevel === 'L3') {
      console.log('  Copying skills...');
      copyAndFill(join(scaffoldDir, '.claude', 'skills'), join(target, '.claude', 'skills'), vars, true);

      // docs structure
      if (!existsSync(join(target, 'docs', 'STRUCTURE.md'))) {
        console.log('  Copying docs structure...');
        copyAndFill(join(scaffoldDir, 'docs'), join(target, 'docs'), vars, true);
      }
    }

    if (adoptLevel === 'L3') {
      console.log('  Writing CLAUDE.md...');
      const template = readFileSync(join(scaffoldDir, 'CLAUDE.md.template'), 'utf-8');
      writeFileSync(join(target, 'CLAUDE.md'), fillTemplate(template, vars), 'utf-8');
    }

    mergeSettings(target);
  } else {
    // New project: full copy
    console.log('  Copying skills...');
    copyAndFill(join(scaffoldDir, '.claude', 'skills'), join(target, '.claude', 'skills'), vars, false);

    console.log('  Copying knowledge base...');
    copyAndFill(join(scaffoldDir, '.claude', 'knowledge'), join(target, '.claude', 'knowledge'), vars, false);

    // Adapter
    const adapterName = frameworkAdapter(fw);
    if (adapterName) {
      const adapterSrc = join(scaffoldDir, '.claude', 'adapters', adapterName);
      if (existsSync(adapterSrc)) {
        console.log(`  Copying ${adapterName} adapter...`);
        copyAndFill(adapterSrc, join(target, '.claude', 'adapters', adapterName), vars, false);
      }
    }

    console.log('  Writing CLAUDE.md...');
    const template = readFileSync(join(scaffoldDir, 'CLAUDE.md.template'), 'utf-8');
    writeFileSync(join(target, 'CLAUDE.md'), fillTemplate(template, vars), 'utf-8');

    console.log('  Writing ROADMAP.md...');
    const roadmapTemplate = readFileSync(join(scaffoldDir, 'ROADMAP.md.template'), 'utf-8');
    writeFileSync(join(target, 'ROADMAP.md'), fillTemplate(roadmapTemplate, vars), 'utf-8');

    console.log('  Writing settings.json...');
    const settingsTemplate = readFileSync(join(scaffoldDir, '.claude', 'settings.json.template'), 'utf-8');
    mkdirSync(join(target, '.claude'), { recursive: true });
    writeFileSync(join(target, '.claude', 'settings.json'), fillTemplate(settingsTemplate, vars), 'utf-8');

    console.log('  Copying docs structure...');
    copyAndFill(join(scaffoldDir, 'docs'), join(target, 'docs'), vars, false);
  }

  // ── Initialize empty knowledge files ──
  const codebaseReality = join(target, '.claude', 'knowledge', 'codebase-reality.md');
  if (!existsSync(codebaseReality)) {
    const tpl = readFileSync(join(scaffoldDir, '.claude', 'knowledge', 'codebase-reality.md.template'), 'utf-8');
    writeFileSync(codebaseReality, tpl, 'utf-8');
  }
  const bugPatterns = join(target, '.claude', 'knowledge', 'bug-patterns.md');
  if (!existsSync(bugPatterns)) {
    const tpl = readFileSync(join(scaffoldDir, '.claude', 'knowledge', 'bug-patterns.md.template'), 'utf-8');
    writeFileSync(bugPatterns, tpl, 'utf-8');
  }

  // ── Done ──
  console.log('');
  done('Harness installed!');
  console.log('');
  console.log('  Available skills:');
  console.log('    feature-analyzer  — "Build X", "Add feature Y"');
  console.log('    feature-implement — "Implement tasks for X"');
  console.log('    bug-fixer         — "Bug: ...", "X is broken"');
  console.log('    refactor-expert   — "Refactor X", "Too big"');
  console.log('    roadmap           — manual: /roadmap <type> <name>');
  console.log('');
  console.log('  Next steps:');
  console.log(`    ${testCmd}`);
  console.log(`    ${formatCmd}`);
  console.log(`    ${saCmd}`);
  console.log('');

  rl?.close();
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
