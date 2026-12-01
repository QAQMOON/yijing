import Seo from '../components/Seo.jsx';
import styles from './Legal.module.css';

export default function Privacy() {
  return (
    <div className={styles.page}>
      <Seo
        title="隐私政策 · 易解"
        description="易解隐私政策说明排盘输入、卦历记录、AI 解读、账号与积分记录的数据处理原则。"
        path="/privacy"
      />
      <p className={styles.eyebrow}>PRIVACY</p>
      <h1 className={styles.title}>隐私政策</h1>
      <p className={styles.updated}>最后更新：2026 年 12 月 1 日</p>

      <section className={styles.section}>
        <h2>基本原则</h2>
        <p>易解的排盘计算（包括出生地经度和均时差校正）在当前设备完成。你主动保存的卦历记录存放在当前浏览器；登录账户、积分账本和 AI 报告则保存在 Supabase 云端。使用第三方电脑解卦或 AI 解读时，相关输入会按下文说明发送到提供该功能的服务。</p>
      </section>

      <section className={styles.section}>
        <h2>可能处理的信息</h2>
        <ul>
          <li>排盘输入：出生日期与时间、性别、历法类型、出生地、起卦时间、卦象和占事描述等。</li>
          <li>本地卦历：你主动保存的每日一卦或六爻记录与备注，保存在浏览器站点数据中。</li>
          <li>云端账户：Supabase Auth 登录邮箱、账户资料、积分余额与积分流水。</li>
          <li>云端 AI 报告：你提交的排盘上下文、问题、解读设置和生成的报告内容，用于报告历史、计费与幂等处理。</li>
          <li>服务访问记录：托管平台和外部服务可能按其规则处理请求时间、网络和诊断日志。</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>外部接口</h2>
        <ul>
          <li>六爻电脑解卦：使用该功能时，起卦时间和六爻数据会由易解服务端提交给第三方 <code>p.china95.com</code> 获取参考解读；当前请求还包含代码设定的固定背景参数，不代表你的实际出生资料。</li>
          <li>AI 解读：使用六爻、八字、紫微或双术合参 AI 功能时，排盘上下文、问题（如有）、所选重点和解读设置会经易解服务端发送给 DeepSeek 生成文本。成功报告及其排盘内容会保存在 Supabase 云端，并关联到账户；所需积分也会记入云端账本。</li>
        </ul>
        <p>第三方和托管服务对其接收数据的处理还受各自条款与隐私政策约束。不要提交不希望传给相应服务的信息。</p>
      </section>

      <section className={styles.section}>
        <h2>支付与云端账户</h2>
        <p>当前套餐页只展示套餐说明，不会创建真实支付订单。启用云端账户后，Supabase 会保存登录账户、积分流水和 AI 报告历史。你可以在报告历史中逐条删除 AI 报告；删除报告不会撤销已经发生的积分扣减，积分账本记录仍保留。当前界面未提供云端账户或积分账本的导出、账户注销与完整删除申请入口。</p>
      </section>

      <section className={styles.section}>
        <h2>你的控制权</h2>
        <p>卦历记录可在“卦历”页面导入、导出或删除；清除浏览器站点数据也会移除该浏览器中的本地记录。退出登录只结束当前设备上的登录会话，清除浏览器站点数据也不会删除 Supabase 中的账户、积分流水或云端报告。云端 AI 报告可以在报告历史页面逐条删除；当前没有账户注销或云端账户数据完整删除的自助功能。</p>
      </section>
    </div>
  );
}
