import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { switchRelease } from '../scripts/local-site/release.mjs'

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(),'campus-site-'))
  t.onTestFinished(() => rmSync(home, {recursive:true,force:true}))
  for (const name of ['a','b','c']) {
    const dir = join(home,'releases',name)
    mkdirSync(join(dir,'assets'), {recursive:true})
    writeFileSync(join(dir,'assets','scene-' + name.repeat(8) + '.js'), name)
    const file = 'assets/scene-' + name.repeat(8) + '.js'
    const integrity = {[file]: 'sha256-' + createHash('sha256').update(name).digest('base64')}
    const entry = '<html lang="en">' + name.repeat(20) + '</html>'
    const worker = '// local test worker'
    const id = createHash('sha256').update(worker).update('index.html').update(entry)
      .update(file).update(name).digest('hex').slice(0,20)
    writeFileSync(join(dir,'index.html'), entry.replace('<html ', '<html data-release="' + id + '" '))
    writeFileSync(join(dir,'sw.js'), 'const revision = "' + id + '", files = ' +
      JSON.stringify(['index.html', file]) + ', integrity = ' + JSON.stringify(integrity) + '\n' + worker)
    mkdirSync(join(dir,'music'))
    writeFileSync(join(dir,'music',name+'.mp3'),name)
  }
  symlinkSync('releases/a', join(home,'current'))
  return home
}

test('publication requires an uncontested lock and the expected current release', t => {
  const home = fixture(t)
  expect(() => switchRelease(home,'releases/c','b')).toThrow(/changed/)
  mkdirSync(join(home,'publish.lock'))
  expect(() => switchRelease(home,'releases/a','b')).toThrow(/EEXIST/)
  expect(readlinkSync(join(home,'current'))).toBe('releases/a')
})

test('keep old lazy chunks across two promotions and rollback without replacing stable paths', t => {
  const home = fixture(t)
  switchRelease(home,'releases/a','b')
  switchRelease(home,'releases/b','c')
  switchRelease(home,'releases/c','a')
  for(const name of ['a','b','c'])
    expect(readFileSync(join(home,'current/assets/scene-'+name.repeat(8)+'.js'),'utf8')).toBe(name)
  expect(readFileSync(join(home,'current/index.html'),'utf8')).toContain('a'.repeat(20))
})

test('refuse incomplete editions and non-release paths', t => {
  const home = fixture(t)
  for(const target of ['../other','', 'a/b','..']) expect(() => switchRelease(home,'releases/a',target)).toThrow()
  writeFileSync(join(home,'releases/b/sw.js'),'incomplete')
  expect(() => switchRelease(home,'releases/a','b')).toThrow(/stamp/)
  expect(readlinkSync(join(home,'current'))).toBe('releases/a')
})

test('matching stamps cannot promote a missing or damaged file', t => {
  const home = fixture(t)
  const chunk = join(home,'releases/b/assets/scene-bbbbbbbb.js')
  writeFileSync(chunk,'damaged')
  expect(() => switchRelease(home,'releases/a','b')).toThrow(/integrity/)
  rmSync(chunk)
  expect(() => switchRelease(home,'releases/a','b')).toThrow()
  expect(readlinkSync(join(home,'current'))).toBe('releases/a')
})
test('keep previous music available but never silently drop the listening room', t => {
  const home = fixture(t)
  mkdirSync(join(home,'current/listen'))
  expect(() => switchRelease(home,'releases/a','b')).toThrow(/listen/)
  mkdirSync(join(home,'releases/b/listen'))
  switchRelease(home,'releases/a','b')
  expect(readFileSync(join(home,'current/music/a.mp3'),'utf8')).toBe('a')
})

test.for(["index.html","sw.js"])('a truncated %s cannot switch even with the right stamp', (file,t) => {
  const home = fixture(t)
  const path = join(home,'releases/b',file)
  writeFileSync(path, readFileSync(path).subarray(0,-1))
  expect(() => switchRelease(home,'releases/a','b')).toThrow(/revision/)
  expect(readlinkSync(join(home,'current'))).toBe('releases/a')
})
