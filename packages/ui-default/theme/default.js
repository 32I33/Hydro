import 'normalize.css/normalize.css';
import 'allotment/dist/style.css';
import 'katex/dist/katex.min.css';
import '@mantine/core/styles.css';
import '@mantine/notifications/styles.css';
import 'mantine-contextmenu/styles.css';
import '@fontsource/fira-code';
import '@fontsource/source-code-pro';
import '@fontsource/roboto-mono';
import '@fontsource/inconsolata';
import '@fontsource/ubuntu-mono';
import '@fontsource/pt-mono';
import '@fontsource/dm-mono';
import '@fontsource/jetbrains-mono';
import 'vj/misc/float.styl';
import 'vj/misc/typography.styl';
import 'vj/misc/textalign.styl';
import 'vj/misc/grid.styl';
import 'vj/misc/slideout.styl';
import 'vj/misc/.iconfont/webicon.styl';
import 'vj/misc/immersive.styl';
import 'vj/misc/structure.styl';
import 'vj/misc/section.styl';
import 'vj/misc/nothing.styl';
import 'vj/components/editor/cmeditor.styl';
import './dark.styl';
// AICOJ 是线上主题：Squady 深色皮肤（含 125 处 !important）会压过 AICOJ 的纸白底，
// 导致全站变黑、按钮变紫。保留文件给 squadytheme-ui 分支使用，主线不引入。
import './bp6-compat.css';
// AICOJ · Pixel Arcade 主题层（必须在 dark.styl 之后，选择器自带 html body 前缀以压过页面样式）
import './aicoj/tokens.css';
import './aicoj/base.css';
import './aicoj/nav.css';
import './aicoj/components.css';
import './aicoj/problem.css';
import './aicoj/camp.css';
import './aicoj/pages.css';
import './aicoj/home.css';

// load all page stylesheets
const pageStyleReq = require.context('../', true, /\.page\.styl$/i);
pageStyleReq.keys().map((key) => pageStyleReq(key));
const pageStyleReqDefault = require.context('../', true, /\.page\.default\.styl$/i);
pageStyleReqDefault.keys().map((key) => pageStyleReqDefault(key));
