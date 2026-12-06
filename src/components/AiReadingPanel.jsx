import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CREDIT_COSTS } from '../data/creditPlans.js';
import { useAccount } from '../hooks/useAccount.js';
import { useAiReading } from '../hooks/useAiReading.js';
import AiReportText from './AiReportText.jsx';
import styles from './AiReadingPanel.module.css';

export default function AiReadingPanel({
  domain,
  heading,
  subtitle,
  focusOptions = null,
  defaultFocus = 'overall',
  buildRequest,
  buttonLabel = '生成 AI 解读',
  thinkingTitle = '正在推演，请稍候',
  thinkingDescription = '正在校验排盘上下文并组织解读报告。',
  thinkingSteps = [],
  basisTitle = '解读依据会随请求传入',
  basisItems = [],
}) {
  const { account } = useAccount();
  const [focus, setFocus] = useState(defaultFocus);
  const [style, setStyle] = useState('plain');
  const [depth, setDepth] = useState('brief');
  const { status, result, error, isLoading, isStreaming, request, cancel } = useAiReading();
  const cost = CREDIT_COSTS.aiReading;
  const focusLabel = focusOptions?.find((item) => item.value === focus)?.label || '';

  const handleGenerate = () => {
    const requestData = buildRequest({ focus, focusLabel, style, depth });
    return request({
      domain,
      title: requestData.title,
      chart: requestData.chart,
      question: requestData.question,
      style,
      depth,
    });
  };

  return (
    <section className={styles.section}>
      <div className={styles.head}>
        <div>
          <h2>{heading}</h2>
          <p>{subtitle}</p>
        </div>
        <span className={styles.costBadge}>{cost} 积分/次</span>
      </div>

      <div className={styles.card}>
        <div className={styles.controls}>
          {Array.isArray(focusOptions) && focusOptions.length > 0 && (
            <label>
              <span>解读重点</span>
              <select value={focus} onChange={(event) => setFocus(event.target.value)}>
                {focusOptions.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            <span>解读风格</span>
            <select value={style} onChange={(event) => setStyle(event.target.value)}>
              <option value="plain">通俗版</option>
              <option value="scholar">严谨版</option>
            </select>
          </label>
          <label>
            <span>篇幅</span>
            <select value={depth} onChange={(event) => setDepth(event.target.value)}>
              <option value="brief">精简</option>
              <option value="full">完整</option>
            </select>
          </label>
        </div>

        {!account && (
          <div className={styles.notice}>
            <p>登录后可使用 AI 解读，新账户赠送试用积分。</p>
            <Link to="/account" className={styles.inlineLink}>去登录</Link>
          </div>
        )}

        {account && account.credits < cost && (
          <div className={styles.notice}>
            <p>当前积分不足，需要 {cost} 积分。</p>
            <Link to="/pricing" className={styles.inlineLink}>购买积分</Link>
          </div>
        )}

        {account && account.credits >= cost && (
          <div className={styles.actionRow}>
            <button
              className={styles.button}
              type="button"
              disabled={isLoading}
              onClick={handleGenerate}
            >
              {isLoading ? '正在生成' : buttonLabel}
            </button>
            {isLoading && (
              <button className={styles.cancelButton} type="button" onClick={cancel}>
                取消
              </button>
            )}
          </div>
        )}

        {status === 'loading' && (
          <div className={styles.thinking} role="status" aria-live="polite" aria-busy="true">
            <div className={styles.thinkingOrb} aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className={styles.thinkingContent}>
              <strong>{thinkingTitle}</strong>
              <p>{thinkingDescription}</p>
              {thinkingSteps.length > 0 && (
                <div className={styles.thinkingSteps} aria-hidden="true">
                  {thinkingSteps.map((step) => (
                    <span key={step}>{step}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div className={styles.basis}>
          <strong>{basisTitle}</strong>
          {basisItems.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>

        {status === 'error' && (
          <p className={styles.error} role="alert">{error}</p>
        )}

        {(status === 'ready' || isStreaming) && result && (
          <AiReportText text={result} showCopy={!isStreaming} />
        )}
      </div>
    </section>
  );
}
