import { bookHeight } from './motion.ts'

export const cabinetX = -.65
export const cabinetZ = -1.5
export const cabinetColumns = 4
export const cabinetRows = 2
export const shelfScale = .78
export const deskAt: [number, number, number] = [3.57, 0, -.02]
export const portraitBounds = { x0: 2.38, x1: 6.08, y0: 2.88, y1: 5.07, z: -2.62 }
const columnWidth = 1.05
const mullionWidth = .16
const cellHeight = 1.18
const shelfThickness = .10
const plinthHeight = .64
export const cabinetWidth = cabinetColumns * columnWidth + (cabinetColumns + 1) * mullionWidth

export function shelfSlot(index: number): [number, number, number] {
  const column = index % cabinetColumns
  const row = cabinetRows - 1 - Math.floor(index / cabinetColumns)
  return [cabinetX - cabinetWidth / 2 + mullionWidth + column * (columnWidth + mullionWidth) + columnWidth / 2,
    plinthHeight + shelfThickness + row * (cellHeight + shelfThickness) + bookHeight * shelfScale / 2 + .007,
    cabinetZ + .13]
}

const { x0, x1, y0, y1, z } = portraitBounds
export const wallSurveyCenter: [number, number, number] = [x0 + (x1 - x0 - .2) / 4, y1 - (y1 - y0 - .2) / 4, z]
