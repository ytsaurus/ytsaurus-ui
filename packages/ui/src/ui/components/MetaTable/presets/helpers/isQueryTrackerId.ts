export const isQueryTrackerId = (id: string): boolean => {
    /**
     * Query Tracker IDs (TQueryId) use the YTsaurus TGuid format.
     * Each of the four 32-bit hex parts is written without leading zeros.
     * @see https://github.com/ytsaurus/ytsaurus/blob/44bc77eaf8bcfc4456e1b97a2aea1842e2141ee8/yt/yt/client/query_tracker_client/public.h#L21
     * @example 28bb5-75b04b-3fe012f-8b4eda94
     */
    return /^[0-9a-f]{1,8}-[0-9a-f]{1,8}-[0-9a-f]{1,8}-[0-9a-f]{1,8}$/i.test(id);
};
