import { CanvasTexture, SRGBColorSpace } from 'three'

import { numerals, volumes } from './edition'
import { mineralArt } from './mineralArt'

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function imprint(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function fibers(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number) {
  const random = randomSequence(seed)
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 3 === 0 ? 'rgba(245,224,170,.11)' : 'rgba(24,19,13,.12)'
    c.fillRect(random() * w, random() * h, 1 + random() * 6, 1 + random() * 2)
  }
}

export function bookTexture(index: number, topic: string, side: 'cover' | 'spine' | 'paper') {
  const w = side === 'spine' ? 256 : 768
  const h = 1024
  const volume = volumes[index]
  return imprint(w, h, c => {
    const paper = side === 'paper'
    const ink = side === 'spine' ? volume.foil : '#514031'
    c.fillStyle = side === 'spine' ? volume.dye : '#e7cf9e'
    c.fillRect(0, 0, w, h)
    fibers(c, w, h, Math.round(19000 * w / 768), 122 + index)
    const wash = c.createLinearGradient(0, 0, w, h)
    wash.addColorStop(0, '#fff8d32a')
    wash.addColorStop(.48, '#00000000')
    wash.addColorStop(1, side === 'spine' ? '#150f0c65' : '#70432144')
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
    c.strokeStyle = ink
    c.fillStyle = ink
    c.textAlign = 'center'
    c.lineWidth = 3
    c.strokeRect(w * .074, 38, w * .852, h - 76)
    c.lineWidth = 1.5
    c.strokeRect(w * .1, 51, w * .8, h - 102)
    if (side === 'spine') {
      for (const y of [91, 107, 235, 760, 890, 906]) {
        c.fillRect(16, y, w - 32, y === 235 || y === 760 ? 4 : 2)
      }
      c.font = '45px Georgia'
      c.fillText(numerals[index], w / 2, 192)
      c.font = 'bold 60px SimSun, serif'
      Array.from(volume.title).forEach((glyph, i) => c.fillText(glyph, w / 2, 357 + i * 100))
      c.font = '22px Georgia'
      c.fillText('ZIJIN', w / 2, 838)
      return
    }
    if (!paper) {
      c.strokeStyle = volume.dye
      c.lineWidth = 28
      c.strokeRect(19,19,w-38,h-38)
      c.strokeStyle = '#927347'
      c.lineWidth = 2
      c.strokeRect(58,52,w-116,h-104)
    }
    c.font = '27px Georgia'
    c.fillText('Z I J I N   ·   F I E L D   A R C H I V E', w / 2, 123)
    c.font = 'bold 54px SimSun, serif'
    c.fillText(volume.title, w / 2, 215, w * .78)
    c.font = '28px SimSun, serif'
    c.fillText(topic, w / 2, 265, w * .78)
    c.font = '24px Georgia'
    c.fillText(volume.english, w / 2, 309)
    if (paper) etching(c, w, h, index)
    else mineralArt(c, w, h, index)
    c.font = '52px Georgia'
    c.fillText(numerals[index], w / 2, 840)
    c.font = '24px Georgia'
    c.fillText(paper ? 'CATALOGUS   /   ZIJIN' : 'GEOLOGICAL EXPEDITION ATLAS', w / 2, 915)
  })
}

function etching(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  c.save()
  c.translate(w / 2, h * .518)
  c.beginPath()
  c.ellipse(0, 0, 254, 206, 0, 0, Math.PI * 2)
  c.clip()
  c.globalAlpha = .6
  for (let i = 0; i < 25; i++) {
    c.beginPath()
    for (let step = 0; step <= 160; step++) {
      const a = step / 160 * Math.PI * 2
      const scale = .28 + .032 * i
      const distortion = 1 + .14 * Math.sin(a * 3 + seed * .57) + .07 * Math.cos(a * 7 + i * .09)
      const x = Math.cos(a) * 241 * scale * distortion
      const y = Math.sin(a) * 174 * scale * distortion + x * .21
      if (step === 0) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
    c.stroke()
  }
  c.globalAlpha = .85
  c.strokeRect(-175, -139, 350, 278)
  for (let x = -175; x <= 175; x += 14) {
    c.beginPath()
    c.moveTo(x, -139)
    c.lineTo(x, -132)
    c.moveTo(x, 139)
    c.lineTo(x, 132)
    c.stroke()
  }
  c.restore()
}

export function endpaperTexture(index: number) {
  return imprint(640, 896, c => {
    c.fillStyle = '#b7a57c'
    c.fillRect(0, 0, 640, 896)
    fibers(c, 640, 896, 15500, index + 63)
    c.lineWidth = 1.2
    for (let row = -7; row < 35; row++) {
      for (let col = -5; col < 24; col++) {
        const x = col * 31 + (row % 2) * 15.5
        const y = row * 30
        c.strokeStyle = (row + col) % 3 === 0 ? '#604d3a66' : '#e5d3a469'
        c.beginPath()
        c.moveTo(x - 16, y)
        c.quadraticCurveTo(x, y - 19, x + 16, y)
        c.quadraticCurveTo(x, y + 19, x - 16, y)
        c.stroke()
      }
    }
    c.fillStyle = '#d8c7a0'
    c.fillRect(101, 318, 438, 235)
    c.strokeStyle = '#5d4733'
    c.strokeRect(110, 327, 420, 217)
    c.strokeRect(121, 338, 398, 195)
    c.textAlign = 'center'
    c.fillStyle = '#533c28'
    c.font = '21px Georgia'
    c.fillText('EX LIBRIS', 320, 385)
    c.font = '42px SimSun, serif'
    c.fillText('紫金矿业藏书', 320, 452)
    c.font = '20px Georgia'
    c.fillText('FIELD ARCHIVE · ' + numerals[index], 320, 502)
  })
}

export function materialTexture(kind: 'wood' | 'plaster' | 'leaves' | 'stone') {
  return imprint(640, 640, c => {
    const colors = { wood: '#875637', plaster: '#dac39b', leaves: '#d5c194', stone: '#a78a64' }
    c.fillStyle = colors[kind]
    c.fillRect(0, 0, 640, 640)
    const random = randomSequence(518)
    if (kind === 'wood') {
      for (let i = 0; i < 330; i++) {
        const y = random() * 640
        const a = random() * 12
        c.strokeStyle = i % 3 === 0 ? '#e2a66e45' : '#27130950'
        c.lineWidth = .3 + random() * 1.8
        c.beginPath()
        for (let x = 0; x <= 640; x += 6) {
          const value = y + Math.sin(x * .012 + y * .052) * a + Math.cos(x * .025 + y * .017) * a * .24
          if (x === 0) c.moveTo(x, value)
          else c.lineTo(x, value)
        }
        c.stroke()
      }
    }
    if (kind === 'plaster') {
      const wash = c.createLinearGradient(0,0,640,640)
      wash.addColorStop(0,'#fff1c46e');wash.addColorStop(.52,'#fff1c400');wash.addColorStop(1,'#70421e30')
      c.fillStyle=wash;c.fillRect(0,0,640,640)
      for(let j=0;j<19;j++){
        const x=j*34
        c.fillStyle=j%2===0?'#9a7a4833':'#fff3ce28';c.fillRect(x,0,17,640)
        c.fillStyle='#735d2a36';c.fillRect(x,0,1.1,640)
        for(let y=20;y<640;y+=44){
          c.strokeStyle='#997e4b30';c.beginPath();c.ellipse(x+9,y,3.4,8,0,0,Math.PI*2);c.stroke()
        }
      }
    }
    if (kind === 'leaves') {
      for (let y = 2; y < 640; y += 8) {
        c.fillStyle = y % 3 === 0 ? '#73573873' : '#9c80526b'
        c.fillRect(0, y, 640, y % 3 === 0 ? 3 : 1)
      }
    }
    if (kind === 'plaster' || kind === 'stone') {
      for (let i = 0; i < 14000; i++) {
        c.fillStyle = i % 3 === 0 ? '#eedab112' : '#211d140d'
        const r = 1 + random() * 3
        c.fillRect(random() * 640, random() * 640, r, r)
      }
    }
    if (kind !== 'plaster') fibers(c, 640, 640, 11000, 951)
  })
}
