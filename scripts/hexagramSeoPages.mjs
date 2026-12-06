import { HEXAGRAMS } from '../src/data/hexagrams.js';
import { getHexagramFullName } from '../src/utils/liuyaoMeta.js';

const YAO_POSITIONS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

export function buildHexagramSeoPages() {
  return HEXAGRAMS.map((hex) => {
    const fullName = getHexagramFullName(hex);
    const yaoLines = Array.isArray(hex.yaoText)
      ? hex.yaoText.map((text, index) => `${YAO_POSITIONS[index]}：${text}`)
      : [];

    return {
      path: `/liuyao/hexagram/${hex.id}`,
      title: `${fullName} · 六十四卦 · 易解`,
      description: `易解六十四卦第${hex.id}卦${fullName}（${hex.lowerTrigram}下${hex.upperTrigram}上）：${hex.meaning}。卦辞：${hex.judgment}`,
      heading: `${fullName}（第${hex.id}卦）`,
      summary: `${hex.lowerTrigram}下${hex.upperTrigram}上 · ${hex.meaning}。卦辞：${hex.judgment}`,
      priority: '0.7',
      hexagram: {
        id: hex.id,
        fullName,
        meaning: hex.meaning,
        judgment: hex.judgment,
        image: hex.image || '',
        lowerTrigram: hex.lowerTrigram,
        upperTrigram: hex.upperTrigram,
        yaoLines,
      },
    };
  });
}
