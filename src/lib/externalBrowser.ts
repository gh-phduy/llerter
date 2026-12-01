export function isInAppBrowser(): boolean {
  return /Zalo|\bwv\b|FBAN|FBAV|Instagram/i.test(navigator.userAgent);
}

/** Link mở trang ở trình duyệt ngoài; ứng dụng đang chứa trang vẫn có thể chặn các link này. */
export function getExternalBrowserLinks(
  target: URL,
  ios: boolean,
): { chromeUrl: string; safariUrl: string | null } {
  const intent = `intent://${target.host}${target.pathname}#Intent;scheme=${target.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(target.href)};end`;
  return {
    chromeUrl: ios
      ? target.href.replace(/^https:/, 'googlechromes:').replace(/^http:/, 'googlechrome:')
      : intent,
    // Experimental Safari scheme: support depends on iOS and the host app.
    // Only HTTPS is supported; local HTTP previews have no Safari link.
    safariUrl: target.protocol === 'https:' ? target.href.replace(/^https:/, 'x-safari-https:') : null,
  };
}
