#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as readline from 'node:readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCAFFOLD = join(__dirname, '..', 'scaffold');
const CWD = process.cwd();
const IS_TTY = process.stdin.isTTY;
const USE_COLOR = process.stdout.isTTY;

// ─── Version ──────────────────────────────────────────────────────────

const PKG = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf-8'));
const VERSION = PKG.version;

// ─── ANSI colors (only when stdout is a TTY) ──────────────────────────

const c = USE_COLOR
  ? {
      reset: '\x1b[0m',
      bold: '\x1b[1m',
      dim: '\x1b[2m',
      cyan: '\x1b[36m',
      cyanBright: '\x1b[96m',
      green: '\x1b[32m',
      greenBright: '\x1b[92m',
      yellow: '\x1b[33m',
      yellowBright: '\x1b[93m',
      magenta: '\x1b[35m',
      magentaBright: '\x1b[95m',
      blue: '\x1b[34m',
      blueBright: '\x1b[94m',
      red: '\x1b[31m',
      white: '\x1b[37m',
      whiteBright: '\x1b[97m',
      gray: '\x1b[90m',
    }
  : {
      reset: '', bold: '', dim: '', cyan: '', cyanBright: '', green: '', greenBright: '',
      yellow: '', yellowBright: '', magenta: '', magentaBright: '', blue: '', blueBright: '',
      red: '', white: '', whiteBright: '', gray: '',
    };

// ─── Drawing helpers ──────────────────────────────────────────────────

function box(lines, color = 'cyan') {
  const maxLen = Math.max(...lines.map(l => stripAnsi(l).length));
  const top = `  ┌${'─'.repeat(maxLen + 2)}┐`;
  const bottom = `  └${'─'.repeat(maxLen + 2)}┘`;
  console.log(c[color] + c.bold + top + c.reset);
  for (const line of lines) {
    const pad = maxLen - stripAnsi(line).length;
    console.log(`${c[color]}${c.bold}  │${c.reset}  ${line}${' '.repeat(pad)}  ${c[color]}${c.bold}│${c.reset}`);
  }
  console.log(c[color] + c.bold + bottom + c.reset);
}

function stripAnsi(str) {
  return str.replace(/\x1b\[\d+(;\d+)?m/g, '');
}

function banner() {
  console.log('');
  box([
    `${c.cyanBright}${c.bold}Harness PHP${c.reset}  ${c.dim}— Claude Code Engineering Scaffold${c.reset}`,
    `${c.gray}v${VERSION}${c.reset}`,
    '',
    `${c.dim}Bootstrap code-quality gates, verification skills,${c.reset}`,
    `${c.dim}and framework-specific knowledge into PHP projects.${c.reset}`,
  ]);
  console.log('');
}

function header(title) {
  console.log(`\n  ${c.bold}${c.cyanBright}▸ ${title}${c.reset}`);
  console.log(`  ${c.dim}${'─'.repeat(40)}${c.reset}`);
}

function done(msg) {
  console.log(`  ${c.greenBright}${c.bold}✔${c.reset} ${msg}`);
}

function warn(msg) {
  console.log(`  ${c.yellowBright}${c.bold}⚠${c.reset}  ${c.yellow}${msg}${c.reset}`);
}

function err(msg) {
  console.log(`  ${c.red}${c.bold}✘${c.reset} ${c.red}${msg}${c.reset}`);
}

function step(n, total, msg) {
  console.log(`  ${c.cyan}[${n}/${total}]${c.reset} ${msg}`);
}

function label(key) {
  return `${c.dim}${key}:${c.reset}`;
}

function keyValue(key, val, col) {
  const k = `${c.dim}${key}${c.reset}`;
  const v = c[col || 'white'] ? `${c[col || 'white']}${val}${c.reset}` : val;
  console.log(`    ${k}: ${v}`);
}

// ─── UI helpers ───────────────────────────────────────────────────────

const rl = IS_TTY ? readline.createInterface({ input: process.stdin, output: process.stdout }) : null;
const stdinLines = [];
let stdinDone = false;

if (!IS_TTY) {
  process.stdin.setEncoding('utf-8');
  process.stdin.on('data', chunk => {
    const lines = chunk.split('\n');
    stdinLines.push(...lines.slice(0, -1));
    stdinLines.push(lines[lines.length - 1]);
  });
  process.stdin.on('end', () => { stdinDone = true; });
}

async function readLineNonTTY() {
  while (stdinLines.length === 0 && !stdinDone) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  return (stdinLines.shift() || '').trim();
}

const q = IS_TTY
  ? (prompt, def) => new Promise(resolve => {
      const promptText = def
        ? `${c.dim}${prompt} ${c.gray}[${def}]${c.reset}: `
        : `${c.dim}${prompt}${c.reset}: `;
      rl.question(promptText, a => resolve(a.trim() || def || ''));
    })
  : async (_prompt, def) => {
      const answer = await readLineNonTTY();
      return answer || def || '';
    };

// ─── Detection ─────────────────────────────────────────────────────────

function detectExisting() {
  const composerJson = join(CWD, 'composer.json');
  if (!existsSync(composerJson)) return null;

  try {
    const composer = JSON.parse(readFileSync(composerJson, 'utf-8'));
    const deps = { ...composer.require, ...composer['require-dev'] };
    let framework = null;

    if (deps['symfony/framework-bundle']) framework = 'symfony';
    else if (deps['bloom-packages/framework']) framework = 'bloom';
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

    let destFile = dest;
    if (dest.endsWith('.template')) {
      destFile = dest.replace(/\.template$/, '');
    }

    if (merge && existsSync(destFile)) {
      continue;
    }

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

  if (!existsSync(settingsPath) && !existsSync(localPath)) return;

  warn('Existing settings.json detected — permissions & hooks not auto-merged.');
  warn('Manually compare .claude/settings.json.template from scaffold and merge needed entries.');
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
  bloom: {
    devServer: 'php artisan serve',
    consoleCmd: 'php artisan',
    runPrefix: '',
    testCmd: './vendor/bin/phpunit',
    formatCmd: './vendor/bin/php-cs-fixer fix',
    staticAnalysis: './vendor/bin/phpstan analyze',
    installCmd: 'composer install',
    lintCmd: './vendor/bin/phplint',
    architecture: `Laravel-based with Bloom Model Architecture (Data/Logical/Find three-layer pattern).

- **Model**: Data (DB/cache) → Logical (business logic) → Find (queries). Container::save()/rollback() lifecycle.
- **View**: ViewAbstract with init()/run()/getResponse() — response shape {"data":..., "msg":..., "code":...}
- **Routing**: routes/api.php for API routes, routes/web.php for web routes
- **DI**: automatic dependency injection via Laravel service container
- **Testing**: PHPUnit + orchestra/testbench with .env.phpunit
- **Code Generation**: ./vendor/bin/framework codegen/docgen/mapgen`,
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
  if (fw === 'laravel') return 'laravel';
  if (fw === 'bloom') return 'bloom';
  return null;
}

function frameworkLabel(fw) {
  const labels = {
    symfony: `${c.magentaBright}Symfony${c.reset}`,
    laravel: `${c.red}Laravel${c.reset}`,
    bloom: `${c.greenBright}Bloom${c.reset}`,
    slim: `${c.blueBright}Slim${c.reset}`,
    none: `${c.dim}none${c.reset}`,
  };
  return labels[fw] || fw;
}

// ─── Main ──────────────────────────────────────────────────────────────

async function main() {
  banner();

  const existing = detectExisting();

  // ── Mode detection ──
  let mode = 'new';
  let adoptLevel = null;

  if (existing) {
    header('Project detected');
    keyValue('Framework', frameworkLabel(existing.framework || 'none'));
    keyValue('Source dir', existing.srcDir);
    if (existing.hasClaudeMd) keyValue('CLAUDE.md', 'exists', 'green');
    if (existing.hasSkills) keyValue('Skills', 'exist', 'green');
    if (existing.hasKnowledge) keyValue('Knowledge base', 'exists', 'green');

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
        console.log(`\n  ${c.bold}Adoption levels:${c.reset}`);
        console.log(`    ${c.cyan}L1${c.reset} ${c.dim}(minimal)${c.reset}  — knowledge base + quality gate only`);
        console.log(`    ${c.cyan}L2${c.reset} ${c.dim}(standard)${c.reset} — L1 + all skills`);
        console.log(`    ${c.cyan}L3${c.reset} ${c.dim}(full)${c.reset}     — overwrite CLAUDE.md with template`);
        const lv = await q('\n  Choose adoption level', 'L2');
        adoptLevel = lv.toUpperCase().startsWith('L') ? lv.toUpperCase() : 'L2';
      }
    }
  }

  // ── Questions ──
  header('Tech stack');

  let fw;
  if (existing?.framework) {
    console.log(`  ${label('Framework detected')} ${frameworkLabel(existing.framework)}`);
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
  const summaryKeys = ['LANG_VERSION', 'FRAMEWORK', 'SRC_DIR', 'TEST_CMD', 'FORMAT_CMD', 'STATIC_ANALYSIS_CMD'];
  for (const k of summaryKeys) {
    if (vars[k]) keyValue(k, vars[k]);
  }
  keyValue('Mode', `${mode}${adoptLevel ? ` (${adoptLevel})` : ''}`, 'cyan');

  const ok = await q('\n  Proceed with these settings?', 'Y');
  if (!ok.toLowerCase().startsWith('y')) {
    console.log(`\n  ${c.yellow}Aborted.${c.reset}\n`);
    process.exit(0);
  }

  // ── Execute ──
  header('Installing harness');
  console.log('');
  const target = CWD;
  const scaffoldDir = SCAFFOLD;
  const adapterName = frameworkAdapter(fw);
  const hasAdapter = !!(adapterName && existsSync(join(scaffoldDir, '.claude', 'adapters', adapterName)));

  // Compute total steps up front so counters are accurate
  let totalSteps = 0;
  if (mode === 'adopt') {
    totalSteps = 1; // knowledge base
    if (hasAdapter) totalSteps++;
    if (adoptLevel === 'L2' || adoptLevel === 'L3') {
      totalSteps++; // skills
      if (!existsSync(join(target, 'docs', 'STRUCTURE.md'))) totalSteps++; // docs
    }
    if (adoptLevel === 'L3') totalSteps++; // CLAUDE.md
  } else {
    totalSteps = 2; // skills + knowledge
    if (hasAdapter) totalSteps++; // adapter
    totalSteps += 4; // CLAUDE.md + ROADMAP.md + settings.json + docs
  }

  let stepNum = 0;

  if (mode === 'adopt') {
    stepNum++;
    step(stepNum, totalSteps, 'Copying knowledge base');
    copyAndFill(join(scaffoldDir, '.claude', 'knowledge'), join(target, '.claude', 'knowledge'), vars, false);

    if (hasAdapter) {
      const adapterSrc = join(scaffoldDir, '.claude', 'adapters', adapterName);
      stepNum++;
      step(stepNum, totalSteps, `Copying ${adapterName} adapter`);
      copyAndFill(adapterSrc, join(target, '.claude', 'adapters', adapterName), vars, false);
    }

    if (adoptLevel === 'L2' || adoptLevel === 'L3') {
      stepNum++;
      step(stepNum, totalSteps, 'Copying skills');
      copyAndFill(join(scaffoldDir, '.claude', 'skills'), join(target, '.claude', 'skills'), vars, true);

      if (!existsSync(join(target, 'docs', 'STRUCTURE.md'))) {
        stepNum++;
        step(stepNum, totalSteps, 'Copying docs structure');
        copyAndFill(join(scaffoldDir, 'docs'), join(target, 'docs'), vars, true);
      }
    }

    if (adoptLevel === 'L3') {
      stepNum++;
      step(stepNum, totalSteps, 'Writing CLAUDE.md');
      const template = readFileSync(join(scaffoldDir, 'CLAUDE.md.template'), 'utf-8');
      writeFileSync(join(target, 'CLAUDE.md'), fillTemplate(template, vars), 'utf-8');
    }

    mergeSettings(target);
  } else {
    stepNum++;
    step(stepNum, totalSteps, 'Copying skills');
    copyAndFill(join(scaffoldDir, '.claude', 'skills'), join(target, '.claude', 'skills'), vars, false);

    stepNum++;
    step(stepNum, totalSteps, 'Copying knowledge base');
    copyAndFill(join(scaffoldDir, '.claude', 'knowledge'), join(target, '.claude', 'knowledge'), vars, false);

    if (hasAdapter) {
      const adapterSrc = join(scaffoldDir, '.claude', 'adapters', adapterName);
      stepNum++;
      step(stepNum, totalSteps, `Copying ${adapterName} adapter`);
      copyAndFill(adapterSrc, join(target, '.claude', 'adapters', adapterName), vars, false);
    }

    stepNum++;
    step(stepNum, totalSteps, 'Writing CLAUDE.md');
    const template = readFileSync(join(scaffoldDir, 'CLAUDE.md.template'), 'utf-8');
    writeFileSync(join(target, 'CLAUDE.md'), fillTemplate(template, vars), 'utf-8');

    stepNum++;
    step(stepNum, totalSteps, 'Writing ROADMAP.md');
    const roadmapTemplate = readFileSync(join(scaffoldDir, 'ROADMAP.md.template'), 'utf-8');
    writeFileSync(join(target, 'ROADMAP.md'), fillTemplate(roadmapTemplate, vars), 'utf-8');

    stepNum++;
    step(stepNum, totalSteps, 'Writing settings.json');
    const settingsTemplate = readFileSync(join(scaffoldDir, '.claude', 'settings.json.template'), 'utf-8');
    mkdirSync(join(target, '.claude'), { recursive: true });
    writeFileSync(join(target, '.claude', 'settings.json'), fillTemplate(settingsTemplate, vars), 'utf-8');

    stepNum++;
    step(stepNum, totalSteps, 'Copying docs structure');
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
  done(`Harness installed ${c.dim}·${c.reset} ${c.bold}${frameworkLabel(fw)}${c.reset}`);

  console.log(`\n  ${c.bold}${c.cyanBright}Available skills${c.reset}`);
  const skills = [
    ['feature-analyzer', '"Build X", "Add feature Y"'],
    ['feature-implement', '"Implement tasks for X"'],
    ['bug-fixer', '"Bug: ...", "X is broken"'],
    ['refactor-expert', '"Refactor X", "Too big"'],
    ['roadmap', 'manual: /roadmap <type> <name>'],
  ];
  for (const [name, desc] of skills) {
    console.log(`    ${c.cyanBright}${name.padEnd(20)}${c.reset} ${c.dim}— ${desc}${c.reset}`);
  }

  console.log(`\n  ${c.bold}${c.cyanBright}Next steps${c.reset}`);
  const steps = [testCmd, formatCmd, saCmd];
  for (const s of steps) {
    if (s) console.log(`    ${c.dim}▸${c.reset} ${c.gray}${s}${c.reset}`);
  }

  console.log(`\n  ${c.dim}Docs:${c.reset} ${c.gray}https://github.com/scau009/harness-php-scaffold${c.reset}`);
  console.log('');

  rl?.close();
}

main().catch(error => {
  err(error.message);
  process.exit(1);
});
