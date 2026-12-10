/**
 * 登录跳转的站内校验（十一审 P1）。
 *
 * 原来只写 `redirect.startsWith('/') && !redirect.startsWith('//')`，
 * 而 `/\evil.com` 会被浏览器（WHATWG URL）当成协议相对 URL —— 反斜杠在
 * 特殊 scheme 里等价于正斜杠，于是跳到 evil.com。用 URL 解析后比较 origin
 * 才是可靠的做法：站外的、解析失败的一律拒绝。
 */

export function safeRedirectOf(redirect: string, origin: string): string | null {
    if (!redirect) return null;
    try {
        const u = new URL(redirect, origin);
        return u.origin === origin ? `${u.pathname}${u.search}${u.hash}` : null;
    } catch {
        return null;
    }
}
