export const makeAbsoluteUrl = (url: string, origin = window.location.origin): string => {
    return new URL(url, origin).href;
};
