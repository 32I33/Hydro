import $ from 'jquery';
import { AutoloadPage } from 'vj/misc/Page';

function getLoginUrl() {
  const navLogin = $('[name="nav_login"]');
  return navLogin.length > 0 ? navLogin.attr('href') : '/login';
}

function normalizePath(pathname) {
  return pathname.replace(/\/+$/, '') || '/';
}

// 注意：不要在这里自动调用 WebAuthn/passkey（startAuthentication + useBrowserAutofill）。
// 登录页加载即触发浏览器安全密钥弹窗（Windows 安全中心「请插入安全密钥」），
// 在 ZCode 内置浏览器恢复 aicoj.com.cn/login 标签页时会反复弹出，已被移除。
const signinDialogPage = new AutoloadPage('signinDialogPage', null, () => {
  // All login entrances lead to the standalone login page.
  window.showSignInDialog = () => {
    const loginUrl = new URL(getLoginUrl(), window.location.origin);
    if (normalizePath(loginUrl.pathname) === normalizePath(window.location.pathname)) {
      $('input[name="uname"]').trigger('focus');
      return;
    }
    loginUrl.searchParams.set('redirect', window.location.pathname + window.location.search + window.location.hash);
    window.location.href = loginUrl.toString();
  };
});

export default signinDialogPage;
