import { describe, it, expect, vi, afterEach } from 'vitest'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { adminEmails, isAdminEmail } from '@/lib/admin'

afterEach(() => vi.unstubAllEnvs())

describe('public configuration', () => {
  it('grants no administrator access when the allowlist is empty', () => {
    vi.stubEnv('ADMIN_EMAILS', '')
    expect(adminEmails()).toEqual([])
    expect(isAdminEmail('operator@example.test')).toBe(false)
    expect(isAdminEmail(null)).toBe(false)
  })

  it('grants access only to explicitly configured accounts', () => {
    vi.stubEnv('ADMIN_EMAILS', ' Operator@Example.Test, second@example.test ')
    expect(isAdminEmail('operator@example.test')).toBe(true)
    expect(isAdminEmail('SECOND@example.test')).toBe(true)
    expect(isAdminEmail('other@example.test')).toBe(false)
  })
})

describe('publication scanner', () => {
  const script = resolve('scripts/check-public.mjs')
  function check(file?: { name: string; content: string }) {
    const dir = mkdtempSync(join(tmpdir(), 'public-scanner-test-'))
    try {
      writeFileSync(join(dir, '.env.example'), 'DEEPSEEK_API_KEY=\n')
      if (file) writeFileSync(join(dir, file.name), file.content)
      return spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  it('accepts an empty configuration template', () => {
    expect(check().status).toBe(0)
  })

  it('detects a provider-key shape without exposing the value', () => {
    const value = ['sk', '-'].join('') + 'a'.repeat(40)
    const result = check({ name: 'config.txt', content: value })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('possible provider key')
    expect(result.stderr).not.toContain(value)
  })

  it('rejects a private environment file', () => {
    expect(check({ name: '.env.local', content: 'API_KEY=example\n' }).status).toBe(1)
  })
})
