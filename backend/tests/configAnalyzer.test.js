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
    const parsed = analyze('# comment\nexport PORT=5000\nNODE_ENV="staging"\nPAYMENT_API_URL=https://staging.example.test')

    expect(parsed.map(({ keyName }) => keyName)).toEqual(['PORT', 'NODE_ENV', 'PAYMENT_API_URL'])
    expect(parsed.find(({ keyName }) => keyName === 'PORT')).toMatchObject({ safeValue: '5000', isSensitive: false })
    expect(parsed.find(({ keyName }) => keyName === 'NODE_ENV')).toMatchObject({ safeValue: 'staging' })
    expect(parsed.find(({ keyName }) => keyName === 'PAYMENT_API_URL')).toMatchObject({
      safeValue: 'https://staging.example.test',
      isSensitive: false,
    })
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
      analyze('PORT=5000\nNODE_ENV=development\nPAYMENT_API_URL=https://dev.example.test'),
      analyze('PORT=5000\nNODE_ENV=production\nPAYMENT_API_URL=https://prod.example.test'),
    )

    expect(result.matchingKeys).toEqual(['PORT'])
    expect(result.mismatchedKeys).toEqual(['NODE_ENV', 'PAYMENT_API_URL'])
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
