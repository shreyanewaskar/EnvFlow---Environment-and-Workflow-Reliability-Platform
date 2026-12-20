import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnvFile } from '../src/services/configParserService.js'
import { redactConfigurationEntries } from '../src/services/configRedactionService.js'
import { compareConfigurationKeys } from '../src/services/configComparisonService.js'
import ConfigSnapshot from '../src/models/ConfigSnapshot.js'
import { analyzeConfigBuffer } from '../src/services/configAnalysisService.js'

function analyze(text) {
  return redactConfigurationEntries(parseEnvFile(Buffer.from(text)))
}

describe('configuration parser', () => {
  it('parses KEY=VALUE entries, comments, exports, and quoted values', () => {
    const parsed = analyze('# comment\nexport PORT=5000\nNODE_ENV="staging"\nPAYMENT_API_VERSION=v2')

    expect(parsed.map(({ keyName }) => keyName)).toEqual(['PORT', 'NODE_ENV', 'PAYMENT_API_VERSION'])
    expect(parsed.find(({ keyName }) => keyName === 'PORT')).toEqual({ keyName: 'PORT', isPresent: true, isSensitive: false })
    expect(parsed.find(({ keyName }) => keyName === 'NODE_ENV')).toEqual({ keyName: 'NODE_ENV', isPresent: true, isSensitive: false })
    expect(parsed.find(({ keyName }) => keyName === 'PAYMENT_API_VERSION')).toMatchObject({
      safeValue: 'v2',
      isSensitive: false,
    })
  })

  it('rejects duplicate keys without returning the uploaded value', () => {
    expect(() => analyze('DB_PASSWORD=synthetic-secret\nDB_PASSWORD=another-secret'))
      .toThrow('Configuration file contains duplicate keys.')
  })

  it('rejects malformed entries without reflecting input text in errors', () => {
    expect(() => analyze('DATABASE_PASSWORD=do-not-reflect\nNOT A VALID ENTRY'))
      .toThrow('Configuration file contains a malformed entry.')
    try {
      analyze('DATABASE_PASSWORD=do-not-reflect\nNOT A VALID ENTRY')
    } catch (error) {
      expect(error.message).not.toContain('do-not-reflect')
    }
  })

  it('rejects empty files and files with no entries', () => {
    expect(() => parseEnvFile(Buffer.alloc(0))).toThrow('Configuration file is empty.')
    expect(() => analyze('# comments only')).toThrow('Configuration file contains no configuration entries.')
  })

  it('detects conservative sensitive key names and never returns their values', () => {
    const parsed = analyze([
      'DATABASE_PASSWORD=secret-one',
      'APP_SECRET=secret-two',
      'SESSION_TOKEN=secret-three',
      'PAYMENT_API_KEY=secret-four',
      'SIGNING_PRIVATE_KEY=secret-five',
      'SERVICE_CREDENTIAL=secret-six',
    ].join('\n'))

    expect(parsed).toHaveLength(6)
    expect(parsed.every((entry) => entry.isSensitive)).toBe(true)
    expect(parsed.every((entry) => !Object.hasOwn(entry, 'safeValue'))).toBe(true)
    expect(JSON.stringify(parsed)).not.toMatch(/secret-one|secret-two|secret-three|secret-four|secret-five|secret-six/)
  })

  it('clears uploaded bytes immediately after analysis', () => {
    const uploadBuffer = Buffer.from('DATABASE_PASSWORD=transient-secret\nPORT=5000')

    const metadata = analyzeConfigBuffer(uploadBuffer)

    expect(uploadBuffer.every((byte) => byte === 0)).toBe(true)
    expect(JSON.stringify(metadata)).not.toContain('transient-secret')
  })

  it('only retains values for explicitly approved safe keys', () => {
    const parsed = analyze('UNAPPROVED_SETTING=some-value\nPAYMENT_API_URL=https://user:password@example.test')

    expect(parsed[0]).toEqual({ keyName: 'UNAPPROVED_SETTING', isPresent: true, isSensitive: false })
    expect(parsed[1]).toEqual({ keyName: 'PAYMENT_API_URL', isPresent: true, isSensitive: true })
  })

  it('rejects persistence of a value on a sensitive configuration key', async () => {
    const snapshot = new ConfigSnapshot({
      projectId: '665000000000000000000010',
      environmentId: '665000000000000000000020',
      uploadedFileName: '.env.production',
      configurationKeys: [{
        keyName: 'DATABASE_PASSWORD',
        isPresent: true,
        isSensitive: true,
        safeValue: 'must-not-persist',
      }],
    })

    await expect(snapshot.validate()).rejects.toThrow('Sensitive configuration values cannot be stored.')
  })

  it('rejects persistence of non-allowlisted configuration values', async () => {
    const snapshot = new ConfigSnapshot({
      projectId: '665000000000000000000010',
      environmentId: '665000000000000000000020',
      uploadedFileName: '.env.production',
      configurationKeys: [{
        keyName: 'CUSTOM_SETTING',
        isPresent: true,
        isSensitive: false,
        safeValue: 'not-approved',
      }],
    })

    await expect(snapshot.validate()).rejects.toThrow('Configuration value is not approved for persistence.')
  })
})

describe('configuration comparisons', () => {
  it('reports missing keys and extra keys', () => {
    const result = compareConfigurationKeys(
      analyze('PORT=5000\nNODE_ENV=development\nOLD_FLAG=1'),
      analyze('PORT=5000\nNEW_FLAG=1'),
    )

    expect(result.missingKeys).toEqual(['NODE_ENV', 'OLD_FLAG'])
    expect(result.extraKeys).toEqual(['NEW_FLAG'])
  })

  it('reports matching and mismatched values only for approved non-sensitive keys', () => {
    const result = compareConfigurationKeys(
      analyze('PORT=5000\nNODE_ENV=development\nLOG_LEVEL=debug\nPAYMENT_API_VERSION=v1'),
      analyze('PORT=9000\nNODE_ENV=production\nLOG_LEVEL=debug\nPAYMENT_API_VERSION=v2'),
    )

    expect(result.matchingKeys).toEqual(['LOG_LEVEL'])
    expect(result.mismatchedKeys).toEqual(['PAYMENT_API_VERSION'])
    expect(result.uncomparedKeys).toEqual(['PORT', 'NODE_ENV'])
  })

  it('reports sensitive keys present in both environments without comparing values', () => {
    const result = compareConfigurationKeys(
      analyze('DATABASE_PASSWORD=first-secret'),
      analyze('DATABASE_PASSWORD=second-secret'),
    )

    expect(result).toMatchObject({
      missingKeys: [],
      extraKeys: [],
      matchingKeys: [],
      mismatchedKeys: [],
      uncomparedKeys: [],
      uncomparedSensitiveKeys: ['DATABASE_PASSWORD'],
    })
    expect(JSON.stringify(result)).not.toMatch(/first-secret|second-secret/)
  })
})

describe('synthetic demo configuration fixtures', () => {
  it('produces the seven expected Development-to-Production findings without retaining secrets', () => {
    const seedDirectory = fileURLToPath(new URL('../seed/', import.meta.url))
    const readFixture = (name) => analyze(readFileSync(`${seedDirectory}${name}`, 'utf8'))
    const development = readFixture('dev.env')
    const production = readFixture('production.env')
    const result = compareConfigurationKeys(development, production)

    expect(result.mismatchedKeys).toEqual([
      'LOG_LEVEL',
      'PAYMENT_API_VERSION',
      'PAYMENT_TIMEOUT_MS',
      'FEATURE_NEW_CHECKOUT',
    ])
    expect(result.missingKeys).toEqual(['INVENTORY_SYNC_ENABLED', 'DB_PASSWORD'])
    expect(result.extraKeys).toEqual(['PAYMENT_WEBHOOK_SECRET'])
    expect(result.uncomparedKeys).toEqual(['NODE_ENV', 'PORT', 'INVENTORY_SERVICE_URL'])
    expect(JSON.stringify(result)).not.toMatch(/DEMO_ONLY|password_2026|webhook_secret_2026/i)
    expect(JSON.stringify([...development, ...production])).not.toMatch(/DEMO_ONLY|password_2026|webhook_secret_2026/i)
  })
})
