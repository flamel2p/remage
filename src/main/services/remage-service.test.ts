import { randomBytes } from 'node:crypto'
import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultSettings } from '../../shared/contracts'

const applicationDirectory = join(tmpdir(), `remage-service-test-${process.pid}`)
vi.mock('electron', () => ({
  app: {
    isPackaged: false,
    getPath: (name: string) => (name === 'userData' ? applicationDirectory : applicationDirectory)
  }
}))

import { INTAKE_LIMITS } from './intake'
import { RemageService } from './remage-service'

const directories: string[] = []

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'remage-service-source-'))
  directories.push(directory)
  return directory
}

async function waitForIdle(service: RemageService): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (service.snapshot().activeBatchId === null) return
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  throw new Error('The batch did not settle.')
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
  await rm(applicationDirectory, { recursive: true, force: true })
})

describe('RemageService', () => {
  it('keeps source paths opaque, deduplicates intake, processes a strict batch, and exports through a selected destination token', async () => {
    const directory = await temporaryDirectory()
    const source = join(directory, 'source.png')
    const destination = join(directory, 'output')
    await sharp({ create: { width: 48, height: 32, channels: 4, background: { r: 10, g: 20, b: 30, alpha: 0.5 } } }).png().toFile(source)
    await (await import('node:fs/promises')).mkdir(destination)

    const service = new RemageService()
    await service.initialize()
    await service.addPaths([source, source])
    expect(service.snapshot().queue).toHaveLength(1)
    expect(JSON.stringify(service.snapshot())).not.toContain(source)

    const sourceId = service.snapshot().queue[0].id
    await service.submit({ sourceIds: [sourceId], settings: defaultSettings })
    await waitForIdle(service)
    const result = service.snapshot().results[0]
    expect(result.status).toMatch(/completed|unchanged/)

    const destinationId = await service.selectDestination(destination)
    await writeFile(source, 'a changed source must not be exported')
    await service.exportResult(result.id, destinationId)
    expect(service.snapshot().results[0].exportStatus).toBe('exported')
    expect(service.snapshot().results[0]).toMatchObject({ exportPath: null, exportReceipt: { kind: 'native-published', destinationId } })
    expect(JSON.stringify(service.snapshot())).not.toContain(destination)
    const [exported] = await readdir(destination)
    expect((await (await import('node:fs/promises')).readFile(join(destination, exported))).subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    const pendingReceipts: unknown[] = []
    const stop = service.subscribe((event) => { if (event.snapshot.results[0]?.exportStatus === 'exporting') pendingReceipts.push(event.snapshot.results[0].exportReceipt) })
    await expect(service.exportResult(result.id, 'invalid-destination')).rejects.toThrow()
    expect(pendingReceipts).toEqual([undefined])
    expect(service.snapshot().results[0]).toMatchObject({ exportStatus: 'error', exportPath: null })
    expect(service.snapshot().results[0].exportReceipt).toBeUndefined()
    stop()
    await service.dispose()
  })

  it('reports automatic native publication only after the output exists and keeps its destination opaque', async () => {
    const directory = await temporaryDirectory(), source = join(directory, 'source.png'), destination = join(directory, 'automatic')
    const fs = await import('node:fs/promises'); await fs.mkdir(destination)
    await sharp({ create: { width: 20, height: 12, channels: 3, background: '#335577' } }).png().toFile(source)
    const service = new RemageService(); await service.initialize(); const destinationId = await service.selectDestination(destination)
    await service.addPaths([source]); const sourceId = service.snapshot().queue[0].id
    await service.submit({ sourceIds: [sourceId], settings: { ...defaultSettings, mode: 'converter', outputFormat: 'webp', outputDirectory: destinationId } })
    await waitForIdle(service)
    expect(service.snapshot().results[0]).toMatchObject({ exportStatus: 'exported', exportPath: null, settings: { outputDirectory: null }, exportReceipt: { kind: 'native-published', destinationId } })
    const [name] = await fs.readdir(destination); expect((await sharp(join(destination, name)).metadata()).format).toBe('webp')
    expect(JSON.stringify(service.snapshot())).not.toContain(destination)
    await service.dispose()
  })

  it('removes one result or resets all results without touching sources, the queue, or exported files', async () => {
    const directory = await temporaryDirectory(), destination = join(directory, 'output')
    const fs = await import('node:fs/promises'); await fs.mkdir(destination)
    const sources = ['one.png', 'two.png', 'three.png'].map((name) => join(directory, name))
    await Promise.all(sources.map((path, index) => sharp({ create: { width: 16 + index, height: 12, channels: 3, background: '#335577' } }).png().toFile(path)))
    const service = new RemageService(); await service.initialize()
    await service.addPaths(sources)
    await service.submit({ sourceIds: service.snapshot().queue.map((item) => item.id), settings: { ...defaultSettings, mode: 'converter', outputFormat: 'webp' } })
    await waitForIdle(service)
    const [first, second, third] = service.snapshot().results
    const destinationId = await service.selectDestination(destination)
    await service.exportResult(first.id, destinationId)
    const temporary = await fs.readdir(join(applicationDirectory, 'remage'), { recursive: true })

    const afterRemove = await service.removeResult(second.id)
    expect(afterRemove.results.map((result) => result.id)).toEqual([first.id, third.id])
    expect(afterRemove.queue).toHaveLength(3)
    expect((await fs.readdir(join(applicationDirectory, 'remage'), { recursive: true })).length).toBeLessThan(temporary.length)
    await expect(service.removeResult(second.id)).rejects.toThrow(/no longer available/)

    const afterReset = await service.clearResults()
    expect(afterReset.results).toEqual([])
    expect(afterReset.queue).toHaveLength(3)
    expect(await fs.readdir(destination)).toHaveLength(1)
    await Promise.all(sources.map((path) => expect(fs.stat(path)).resolves.toBeTruthy()))
    await service.dispose()
  })

  it('refuses to reset results while a batch is active', async () => {
    const directory = await temporaryDirectory(), source = join(directory, 'source.png')
    await sharp({ create: { width: 20, height: 12, channels: 3, background: '#335577' } }).png().toFile(source)
    const service = new RemageService(); await service.initialize()
    await service.addPaths([source])
    await service.submit({ sourceIds: [service.snapshot().queue[0].id], settings: { ...defaultSettings, mode: 'converter', outputFormat: 'webp' } })
    await expect(service.clearResults()).rejects.toThrow(/Cancel the active batch/)
    await waitForIdle(service)
    await service.dispose()
  })

  it('does not persist a selected output destination', async () => {
    const service = new RemageService()
    await service.initialize()
    await service.savePreferences({ mode: 'optimizer', settings: { ...defaultSettings, outputDirectory: 'opaque-session-destination' } })
    expect((await service.getPreferences()).settings.outputDirectory).toBeNull()
  })

  it('opens only the currently selected output destination and rejects when none exists', async () => {
    const directory = await temporaryDirectory()
    const destination = join(directory, 'output')
    await (await import('node:fs/promises')).mkdir(destination)
    const service = new RemageService()
    await service.initialize()

    const unavailableOpen = vi.fn()
    await expect(service.openOutputDestination(unavailableOpen)).rejects.toThrow('Choose a save destination in Settings first.')
    expect(unavailableOpen).not.toHaveBeenCalled()

    await service.selectOutputDestination(destination)
    const open = vi.fn()
    await service.openOutputDestination(open)
    expect(open).toHaveBeenCalledWith(await (await import('node:fs/promises')).realpath(destination))

    await rm(destination, { recursive: true })
    await expect(service.openOutputDestination(open)).rejects.toThrow('Choose another folder in Settings.')
  })

  it('turns corrupt inspection into one actionable error row', async () => {
    const directory = await temporaryDirectory()
    const corrupt = join(directory, 'corrupt.png')
    await writeFile(corrupt, 'not an image')
    const service = new RemageService()
    await service.initialize()
    await service.addPaths([corrupt])
    expect(service.snapshot().queue).toHaveLength(1)
    expect(service.snapshot().queue[0]).toMatchObject({ status: 'error' })
  })

  it('counts only admitted sources toward the queue size limit and names the limit when rejecting', async () => {
    const directory = await temporaryDirectory()
    const corrupt = join(directory, 'corrupt.png')
    const first = join(directory, 'first.png')
    const second = join(directory, 'second.png')
    await writeFile(corrupt, Buffer.alloc(4096, 1))
    await sharp({ create: { width: 64, height: 64, channels: 3, background: { r: 200, g: 10, b: 60 } } }).png().toFile(first)
    await sharp(randomBytes(64 * 64 * 3), { raw: { width: 64, height: 64, channels: 3 } }).png().toFile(second)
    const { size: firstBytes } = await stat(first)
    expect((await stat(second)).size).toBeGreaterThan(4096)

    const limits = INTAKE_LIMITS as { maxQueueSourceBytes: number }
    const original = limits.maxQueueSourceBytes
    limits.maxQueueSourceBytes = firstBytes + 4095
    try {
      const service = new RemageService()
      await service.initialize()
      await service.addPaths([corrupt])
      await service.addPaths([first, second])
      const queue = service.snapshot().queue
      expect(queue.map((item) => item.status)).toEqual(['error', 'ready', 'error'])
      expect(queue[2].error).toMatch(/would exceed the \d+(\.\d+)? (MiB|GiB) queue size limit/)
    } finally {
      limits.maxQueueSourceBytes = original
    }
  })
})
