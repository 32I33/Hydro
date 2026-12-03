/**
 * 登录页图形验证码（自包含 SVG，不依赖外部服务或 npm 包）。
 *
 * 目的：挡住脚本/AI 代理直接 POST 登录接口，降低撞库与自动化分析。
 * 答案只存在服务端 session 里，前端拿到的只是一张带噪点/旋转字符的 SVG。
 */
import { randomInt } from 'node:crypto';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCaptchaText(length = 4): string {
    let out = '';
    for (let i = 0; i < length; i += 1) out += CHARS[randomInt(0, CHARS.length)];
    return out;
}

function rand(min: number, max: number): number {
    return min + randomInt(0, Math.max(1, max - min));
}

export function renderCaptchaSvg(text: string): string {
    const width = 132;
    const height = 44;
    const parts: string[] = [
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="captcha">`,
        `<rect width="${width}" height="${height}" fill="#fffaf0"/>`,
    ];
    // 背景噪线
    for (let i = 0; i < 6; i += 1) {
        const color = ['#141b2d', '#006c47', '#aa3600'][randomInt(0, 3)];
        parts.push(
            `<line x1="${rand(0, width)}" y1="${rand(0, height)}" x2="${rand(0, width)}" y2="${rand(0, height)}" stroke="${color}" stroke-width="1" opacity="0.28"/>`,
        );
    }
    // 噪点
    for (let i = 0; i < 22; i += 1) {
        parts.push(`<circle cx="${rand(0, width)}" cy="${rand(0, height)}" r="${rand(1, 2)}" fill="#141b2d" opacity="0.22"/>`);
    }
    // 字符：随机纵向偏移 + 旋转，避免规整字体直接被切图识别
    const step = (width - 20) / Math.max(1, text.length);
    for (let i = 0; i < text.length; i += 1) {
        const x = 12 + i * step + rand(-2, 2);
        const y = 30 + rand(-4, 4);
        const angle = rand(-18, 18);
        parts.push(
            `<text x="${x}" y="${y}" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="${rand(22, 26)}" font-weight="800" fill="#141b2d" transform="rotate(${angle} ${x} ${y})">${text[i]}</text>`,
        );
    }
    parts.push('</svg>');
    return parts.join('');
}
