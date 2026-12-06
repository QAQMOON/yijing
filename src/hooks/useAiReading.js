import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from './useAccount.js';
import { apiErrorMessage, authHeaders } from '../utils/apiAuth.js';

const CLIENT_TIMEOUT_MS = 55000;

function extractSseChunk(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) return null;
  const payload = trimmed.slice(5).trim();
  if (!payload || payload === '[DONE]') return { done: true };

  try {
    const parsed = JSON.parse(payload);
    if (parsed.error?.message) {
      throw new Error(parsed.error.message);
    }
    const delta = parsed.delta ?? parsed.choices?.[0]?.delta?.content ?? '';
    const text = parsed.text ?? '';
    return { done: Boolean(parsed.done), delta, text };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { done: false, delta: payload, text: '' };
    }
    throw error;
  }
}

async function consumeSseStream(response, onText) {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || '';

    for (const line of lines) {
      const chunk = extractSseChunk(line);
      if (!chunk) continue;
      if (chunk.text) {
        accumulated = chunk.text;
        onText(accumulated);
      } else if (chunk.delta) {
        accumulated += chunk.delta;
        onText(accumulated);
      }
      if (chunk.done) return accumulated;
    }
  }

  if (buffer.trim()) {
    const chunk = extractSseChunk(buffer);
    if (chunk?.text) {
      accumulated = chunk.text;
      onText(accumulated);
    } else if (chunk?.delta) {
      accumulated += chunk.delta;
      onText(accumulated);
    }
  }

  return accumulated;
}

export function useAiReading({ timeoutMs = CLIENT_TIMEOUT_MS } = {}) {
  const { refreshAccount, session } = useAccount();
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const controllerRef = useRef(null);
  const requestIdRef = useRef(0);

  const cancel = useCallback(() => {
    requestIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setStatus((current) => (current === 'loading' || current === 'streaming' ? 'idle' : current));
  }, []);

  useEffect(() => () => {
    requestIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const request = useCallback(async (body, { fallbackError = 'AI 解读失败' } = {}) => {
    controllerRef.current?.abort();
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;

    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    setError('');
    setResult('');
    setStatus('loading');

    try {
      const response = await fetch('/api/deepseek-reading', {
        method: 'POST',
        headers: authHeaders(session),
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const contentType = response.headers?.get?.('content-type') || '';
      if (response.ok && contentType.includes('text/event-stream')) {
        const finalText = await consumeSseStream(response, (partial) => {
          if (requestId !== requestIdRef.current) return;
          setResult(partial);
          setStatus('streaming');
        });
        if (requestId !== requestIdRef.current) return null;
        if (!finalText) {
          throw new Error('AI 解读暂时没有返回内容，请稍后再试');
        }
        setResult(finalText);
        setStatus('ready');
        await refreshAccount().catch(() => {});
        return { text: finalText };
      }

      const data = await apiErrorMessage(response, fallbackError);
      if (requestId !== requestIdRef.current) return null;
      const text = data.text || '';
      setResult(text);
      await refreshAccount().catch(() => {});
      if (requestId !== requestIdRef.current) return null;
      setStatus('ready');
      return data;
    } catch (err) {
      if (requestId !== requestIdRef.current) return null;
      if (err?.name === 'AbortError') {
        if (timedOut) {
          const message = 'AI 报告生成超时，请稍后重试或选择“精简”篇幅。';
          setError(message);
          setStatus('error');
          return null;
        }
        setStatus('idle');
        return null;
      }
      setError(err?.message || fallbackError);
      setStatus('error');
      return null;
    } finally {
      clearTimeout(timeoutId);
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }, [refreshAccount, session, timeoutMs]);

  return {
    status,
    result,
    error,
    setError,
    isLoading: status === 'loading' || status === 'streaming',
    isStreaming: status === 'streaming',
    request,
    cancel,
  };
}
