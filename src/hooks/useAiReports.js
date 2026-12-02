import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccount } from './useAccount.js';

function reportsUrl(domain, cursor = null) {
  const params = new URLSearchParams();
  if (domain && domain !== 'all') params.set('domain', domain);
  if (cursor) params.set('cursor', cursor);
  const query = params.toString();
  return query ? `/api/reports?${query}` : '/api/reports';
}

async function parseApiResponse(response, fallback) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message || data.error || fallback);
  }
  return data;
}

export function useAiReports(domain = 'all') {
  const { session } = useAccount();
  const [reports, setReports] = useState([]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const reloadVersion = useRef(0);
  const loadMoreVersion = useRef(0);
  const activeLoadController = useRef(null);
  const activeMoreController = useRef(null);
  const loadMoreInFlight = useRef(false);

  const reload = useCallback(async () => {
    activeLoadController.current?.abort();
    activeMoreController.current?.abort();
    activeMoreController.current = null;
    loadMoreInFlight.current = false;
    setIsLoadingMore(false);
    const version = ++reloadVersion.current;
    loadMoreVersion.current += 1;

    if (!session?.access_token) {
      setReports([]);
      setNextCursor(null);
      setHasMore(false);
      setStatus('ready');
      return [];
    }

    const controller = new AbortController();
    activeLoadController.current = controller;
    setStatus('loading');
    setError('');
    setLoadMoreError('');
    try {
      const response = await fetch(reportsUrl(domain), {
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'X-Yijie-Client': 'browser',
        },
      });
      const data = await parseApiResponse(response, '报告历史读取失败');
      if (version !== reloadVersion.current || controller.signal.aborted) return [];
      setReports(data.reports || []);
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
      setStatus('ready');
      return data.reports || [];
    } catch (err) {
      if (version !== reloadVersion.current || controller.signal.aborted) return [];
      setError(err.message || '报告历史读取失败');
      setStatus('error');
      return [];
    } finally {
      if (activeLoadController.current === controller) activeLoadController.current = null;
    }
  }, [domain, session]);

  const loadMore = useCallback(async () => {
    if (!session?.access_token || !hasMore || !nextCursor || loadMoreInFlight.current || status === 'loading') return;

    const reloadAtStart = reloadVersion.current;
    const version = ++loadMoreVersion.current;
    const controller = new AbortController();
    activeMoreController.current = controller;
    loadMoreInFlight.current = true;
    setIsLoadingMore(true);
    setLoadMoreError('');
    try {
      const response = await fetch(reportsUrl(domain, nextCursor), {
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'X-Yijie-Client': 'browser',
        },
      });
      const data = await parseApiResponse(response, '报告历史读取失败');
      if (reloadAtStart !== reloadVersion.current || version !== loadMoreVersion.current || controller.signal.aborted) return;
      setReports((current) => {
        const seen = new Set(current.map((report) => report.id));
        return [...current, ...(data.reports || []).filter((report) => !seen.has(report.id))];
      });
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
      setStatus('ready');
    } catch (err) {
      if (reloadAtStart !== reloadVersion.current || version !== loadMoreVersion.current || controller.signal.aborted) return;
      setLoadMoreError(err.message || '报告历史读取失败');
    } finally {
      if (activeMoreController.current === controller) activeMoreController.current = null;
      if (version === loadMoreVersion.current) {
        loadMoreInFlight.current = false;
        setIsLoadingMore(false);
      }
    }
  }, [domain, hasMore, nextCursor, session, status]);

  useEffect(() => {
    let isActive = true;
    queueMicrotask(() => {
      if (isActive) reload();
    });
    return () => {
      isActive = false;
      activeLoadController.current?.abort();
      activeMoreController.current?.abort();
      activeLoadController.current = null;
      activeMoreController.current = null;
      reloadVersion.current += 1;
      loadMoreVersion.current += 1;
      loadMoreInFlight.current = false;
    };
  }, [reload]);

  const deleteReport = useCallback(async (id) => {
    if (!session?.access_token) throw new Error('请先登录');
    const response = await fetch('/api/reports', {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
        'X-Yijie-Client': 'browser',
      },
      body: JSON.stringify({ id }),
    });
    await parseApiResponse(response, '报告删除失败');
    await reload();
  }, [reload, session]);

  return {
    reports,
    status,
    error,
    loadMoreError,
    reload,
    loadMore,
    hasMore,
    isLoadingMore,
    deleteReport,
  };
}
