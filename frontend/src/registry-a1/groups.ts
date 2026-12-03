import type { RegistryRecord } from './api'
export const groups = [
  { key: 'original-unconfirmed', title: '原件待核', english: 'Source enquiries', tab: '来源核验', className: 'inquiry' },
  { key: 'verified-release', title: '独立编目', english: 'Accession papers', tab: '独立编目', className: 'accession' },
  { key: 'located-excerpt', title: '授权待确认', english: 'Permission files', tab: 'AI 授权', className: 'permission' },
] as const
export type Group = typeof groups[number]
export function inGroup(records: RegistryRecord[], group: Group) {
  // A permission decision changes the writing on the slip, not the record's home folder.
  return records.filter(record => record.sourceState === group.key)
}
export const romans = ['I', 'II', 'III']
export const quantity = (n: number) => String(n).padStart(2, '0')
