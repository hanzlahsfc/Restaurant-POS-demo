#!/usr/bin/env node
/**
 * TikkaPOS deploy smoke test — Node entrypoint.
 *
 * Delegates to scripts/smoke.py, which runs Playwright from the shared venv.
 * Usage: node scripts/smoke.mjs http://localhost:5200/
 * Prints PASS/FAIL lines only; exits non-zero on failure.
 */
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const script = resolve(here, 'smoke.py')
const venvPython = '/workspace/clients/zoujj/work/venv/bin/python'
const python = existsSync(venvPython) ? venvPython : 'python3'
const url = process.argv[2] || 'http://localhost:5200/'

const result = spawnSync(python, [script, url], { stdio: 'inherit' })
process.exit(result.status ?? 1)
