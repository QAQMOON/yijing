export const BRAND_NAME = '易解';

export const SITE_URL = 'https://yijing-pi.vercel.app';

export const SITE_TITLE = '易解 · 古籍依据 AI 解读';

export const SITE_DESCRIPTION = '易解是一套面向中国术数文化的在线应用，提供免费排盘、古籍依据、AI 解读、积分账户与报告历史。';

export const SITE_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const BRAND_TAGLINES = [
  '卦命合参',
  '以卦问事，以命观人',
  '六爻问事，八字观命',
];

export const THEME_STORAGE_KEY = 'yijie-theme';

export const THEMES = [
  { id: 'classic', name: '古黄' },
  { id: 'jade', name: '暖玉' },
  { id: 'apricot', name: '暮杏' },
  { id: 'pine', name: '松烟' },
  { id: 'moon', name: '月白' },
];

export const TOOL_NAV = [
  { to: '/liuyao', label: '六爻' },
  { to: '/bazi', label: '八字' },
  { to: '/ziwei', label: '紫微' },
  { to: '/daliuren', label: '大六壬' },
  { to: '/qimen', label: '奇门' },
  { to: '/classics', label: '藏经阁' },
  { to: '/reports', label: 'AI报告' },
  { to: '/tools', label: '百宝袋' },
  { to: '/history', label: '卦历' },
];

export const FOOTER_NAV = [
  { to: '/pricing', label: '积分套餐' },
  { to: '/privacy', label: '隐私政策' },
  { to: '/terms', label: '服务条款' },
];

export const APP_ROADMAP = [
  {
    stage: '基础功能',
    title: '免费排盘',
    status: '已上线',
    points: ['稳定排盘工具', '资料页面持续完善', '卦历记录备份', '手机端持续优化'],
  },
  {
    stage: '报告服务',
    title: 'AI 解读',
    status: '已上线',
    points: ['按卦盘上下文生成解读', '古籍依据层', '报告历史', '额度保护'],
  },
  {
    stage: '账户服务',
    title: '账户与积分',
    status: 'MVP 已上线',
    points: ['邮箱验证码登录', '服务端积分账本与扣费', '云端报告历史同步', '真实充值与退款后续接入'],
  },
  {
    stage: '综合报告',
    title: '双术合参（规划三术）',
    status: '双术已上线',
    points: ['八字长期结构', '六爻当下问事', '双术合参报告已上线', '紫微后续扩展为三术合参'],
  },
];

export function getRandomBrandTagline() {
  const index = Math.floor(Math.random() * BRAND_TAGLINES.length);
  return BRAND_TAGLINES[index];
}
