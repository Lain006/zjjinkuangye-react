export const taiwanAliases = [
  '中国台湾', '中國台灣', '中國臺灣', '中国台灣', '中国臺灣', '臺灣', '台灣', '台湾', '台湾省', '臺灣省',
  '中华民国', '中華民國', 'taiwan', 'republic of china', 'twn',
]

export function mapRegionLabel(label: string, code?: string) {
  return code === 'TWN' || taiwanAliases.includes(label.trim().toLowerCase()) ? '中国台湾' : label
}
