"use client";
import { useCallback, useEffect, useRef, useState } from "react";
/**
 * Offset-paginated list with "Load more". Items are de-duplicated by key, so rows that shift
 * between pages (after a removal) are never shown twice.
 */
export function usePagedList(fetchPage, keyOf) {
    const fetchRef = useRef(fetchPage);
    const keyRef = useRef(keyOf);
    useEffect(() => {
        fetchRef.current = fetchPage;
        keyRef.current = keyOf;
    });
    const [items, setItems] = useState([]);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState(null);
    const [pagination, setPagination] = useState(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const controllerRef = useRef(null);
    /** Items removed locally since the last fetch: offset pages have shifted by this much. */
    const removedRef = useRef(0);
    useEffect(() => {
        const controller = new AbortController();
        controllerRef.current = controller;
        fetchRef.current(1, controller.signal)
            .then((res) => {
            if (controller.signal.aborted)
                return;
            removedRef.current = 0;
            setItems(res.items);
            setPagination(res.pagination);
            setStatus("ready");
            setError(null);
        })
            .catch((e) => {
            if (controller.signal.aborted)
                return;
            setError(e);
            setStatus("error");
        });
        return () => controller.abort();
    }, [attempt]);
    const reload = useCallback(() => {
        setStatus("loading");
        setAttempt((n) => n + 1);
    }, []);
    const hasMore = pagination !== null && pagination.page < pagination.totalPages;
    const loadMore = useCallback(async () => {
        if (!pagination || loadingMore || pagination.page >= pagination.totalPages)
            return;
        setLoadingMore(true);
        try {
            const signal = controllerRef.current?.signal ?? new AbortController().signal;
            // After local removals, rows from the next page slid back into the current one: re-read it too.
            const shifted = removedRef.current > 0 ? await fetchRef.current(pagination.page, signal) : null;
            const res = await fetchRef.current(pagination.page + 1, signal);
            if (signal.aborted)
                return;
            removedRef.current = 0;
            const incoming = [...(shifted?.items ?? []), ...res.items];
            setItems((prev) => {
                const seen = new Set(prev.map(keyRef.current));
                return [...prev, ...incoming.filter((i) => !seen.has(keyRef.current(i)) && seen.add(keyRef.current(i)))];
            });
            setPagination(res.pagination);
        }
        catch (e) {
            setError(e);
            throw e;
        }
        finally {
            setLoadingMore(false);
        }
    }, [pagination, loadingMore]);
    /** Drops an item locally after the server confirmed its removal. */
    const removeItem = useCallback((key) => {
        removedRef.current += 1;
        setItems((prev) => prev.filter((i) => keyRef.current(i) !== key));
        setPagination((p) => (p ? { ...p, total: Math.max(0, p.total - 1) } : p));
    }, []);
    return { items, status, error, pagination, hasMore, loadingMore, loadMore, reload, removeItem };
}
