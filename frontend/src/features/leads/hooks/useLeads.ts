
import { useCallback, useEffect, useMemo, useState } from 'react';

import { leadsApi } from '../../../api/leads.api';

import type {
  LeadCategory,
  LeadStatus,
  PaginatedLeads,
} from '../../../api/types';

interface UseLeadsOptions {
  page: number;
  limit: number;
  status?: LeadStatus;
  category?: LeadCategory;
  search?: string;
}

interface LeadsState {
  key: string;
  result: PaginatedLeads;
  error: string | null;
}

const INITIAL_RESULT: PaginatedLeads = {
  data: [],
  total: 0,
  page: 1,
  limit: 10,
};

const INITIAL_STATE: LeadsState = {
  key: '',
  result: INITIAL_RESULT,
  error: null,
};

export function useLeads(options: UseLeadsOptions) {
  const [state, setState] = useState<LeadsState>(INITIAL_STATE);
  const [reloadKey, setReloadKey] = useState(0);

  const params = useMemo(
    () => ({
      page: options.page,
      limit: options.limit,
      status: options.status,
      category: options.category,
      search: options.search,
    }),
    [
      options.page,
      options.limit,
      options.status,
      options.category,
      options.search,
    ],
  );

  const requestKey = `${JSON.stringify(params)}:${reloadKey}`;

  const reload = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    leadsApi
      .list(params)
      .then((response) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            result: response,
            error: null,
          });
        }
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setState({
            key: requestKey,
            result: INITIAL_RESULT,
            error:
              requestError instanceof Error
                ? requestError.message
                : 'Unable to load leads.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [params, requestKey]);

  const isCurrentRequest = state.key === requestKey;

  return {
    ...state.result,
    loading: !isCurrentRequest,
    error: isCurrentRequest ? state.error : null,
    reload,
  };
}
