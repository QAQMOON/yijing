# 易解

易解是一套面向中国术数文化的在线工具站。当前阶段已经完成公开排盘工具、DeepSeek AI 解读入口、Supabase 云端账号、服务端积分校验扣减与云端 AI 报告历史；真实支付仍预留为后续接入。

在线地址：<https://yijing-pi.vercel.app>

## 当前功能

- 六爻起卦、六十四卦查询、纳甲排盘与电脑解卦
- 八字排盘、四柱十神、大运流年、神煞展示与真太阳时校准
- 紫微斗数十二宫命盘
- 大六壬学习版天地盘、十二天将、四课与部分三传取法演示
- 奇门遁甲九宫排盘
- 本地卦历记录、导入与导出
- Supabase 邮箱验证码登录、云端积分余额、积分流水和套餐页
- 六爻、八字、紫微和双术合参 DeepSeek AI 深度解读入口
- 双术合参报告 MVP：八字长期结构 + 六爻当下问事
- 服务端检查积分、成功后扣减并保存 AI 报告到 `ai_reports`
- 隐私政策、服务条款、产品路线与页面 SEO 基础
- robots、sitemap、manifest 与公开路由静态 HTML 生成

## 产品路线

1. 工具站：稳定排盘工具、独立 SEO、Vercel 部署和合规入口。
2. DeepSeek AI 解读：通过服务端接口调用 DeepSeek，支持严谨版和通俗版解读。
3. 双术合参报告：首版先合八字与六爻，紫微作为后续扩展。
4. 商业化基础闭环：Supabase Auth、云端 profile、积分账本、云端报告历史、服务端扣费。
5. 正式支付：接微信支付、支付宝或 Stripe 回调，订单支付成功后发放积分。

更详细的路线见 [docs/product-roadmap.md](docs/product-roadmap.md)。最近一次代码接续、验证结果和待办见 [2026-12-06 接续记录](docs/project-status-2026-12-06.md)。

## 技术栈

- Vite + React
- React Router
- CSS Modules
- lunar-javascript
- iztro
- Vercel

## 本地开发

```bash
npm install
npm run dev
```

常用命令：

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

`npm run build` 会先生成 sitemap，再执行 Vite 构建，最后运行 `scripts/prerender-static.mjs`，为公开路由生成带独立 title、description、canonical 和基础正文的静态 HTML。`npm run test:e2e` 会自动构建、注入本地 fake Supabase 客户端配置、启动 Vite preview、运行 Playwright mock smoke tests，并在结束后关闭本地服务；它不依赖真实 Supabase 或 DeepSeek。部署后可用 `SMOKE_BASE_URL=https://your-domain npm run smoke:prod` 做公开站冒烟；真实 Supabase + DeepSeek 链路验收见 [docs/production-smoke-test.md](docs/production-smoke-test.md)。

本地 `npm run dev` 会直接处理 `/api/liuyao-reading`、`/api/account` 和 `/api/reports`。八字年/月柱、真太阳时、起运和大运在浏览器本地按统一规则计算，不请求校时服务。未配置 `DEEPSEEK_API_KEY` 时，`/api/deepseek-reading` 会返回本地不可用提示；配置 `DEEPSEEK_API_KEY` 后，AI 接口会在本地调用 DeepSeek。

如需有意把未实现的接口请求转发到某个开发/预览 API，可在启动 Vite 前设置 `YIJIE_DEV_API_PROXY_TARGET` 为目标 HTTP(S) origin；Vite 启动时会在终端显示该目标。此变量没有默认值，也不会继承 `VITE_APP_BASE_URL`。不要把生产服务作为默认代理目标。

## 环境变量

复制 `.env.example` 并在本地或 Vercel 中配置实际值。DeepSeek 密钥只能放在服务端环境变量中，不要使用 `VITE_` 前缀暴露到浏览器。

本地开发会把白名单内的服务端环境变量加载给 API，已有 shell 环境变量优先。修改这些配置后请完整退出并重启 `npm run dev`。`npm run preview` 只预览静态构建，不提供上述本地 API。

AI 解读需要在 Vercel 项目环境变量中配置：

```text
DEEPSEEK_API_KEY  填你的 DeepSeek Key
DEEPSEEK_MODEL=deepseek-chat
AI_RATE_LIMIT_WINDOW_MS=600000
AI_RATE_LIMIT_MAX=8
AI_DAILY_LIMIT_MAX=40
```

商业化基础闭环还需要在 Vercel 项目环境变量中配置：

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

上线前必须按顺序应用 Supabase migrations：`0001_accounts_credits_reports.sql`、`0002_commercial_mvp_rpc.sql`、`0003_ai_report_idempotency.sql`、`0004_shared_account_queries.sql`、`0005_fix_report_idempotency_column_ambiguity.sql`。当前不接真实微信、支付宝或 Stripe 支付；`/pricing` 只保留套餐说明和后续支付入口。

积分余额使用数据库聚合查询；报告历史采用基于创建时间和报告 ID 的游标分页；AI 短时与日限流由数据库 RPC 跨服务实例原子执行。

当前前端八字主盘在浏览器本地按出生地经度与近似均时差计算真太阳时；年/月柱和起运使用精确节气时刻。`api/metaphysics.py` 仍保留旧版服务端校时实现，不再作为主盘计算链路。该旧函数使用 `api/metaphysics_core/` 中 vendored 的 `superzhang21/metaphysics-steward` 八字相关 MIT 子集，依赖见 `requirements.txt`。

## 部署

项目继续使用 Vercel。`vercel.json` 已配置 SPA 路由 fallback 和基础安全头，直接访问 `/bazi`、`/privacy`、`/qimen/display` 等前端路由时会回落到 `index.html`。

`public/robots.txt`、`public/sitemap.xml` 和 `public/manifest.webmanifest` 会作为真实静态文件发布，不参与 SPA fallback。

发布前检查清单见 [docs/deployment-checklist.md](docs/deployment-checklist.md)，部署后真实链路验收见 [docs/production-smoke-test.md](docs/production-smoke-test.md)。GitHub Actions `CI` 会在 `main` / `master` 的 push 和 pull request 上执行测试、lint、构建、sitemap 稳定性检查、高危依赖审计和 Playwright E2E。
