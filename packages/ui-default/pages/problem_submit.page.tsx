import $ from 'jquery';
import Editor from 'vj/components/editor';
import { NamedPage } from 'vj/misc/Page';

const page = new NamedPage(['problem_submit', 'contest_detail_problem_submit', 'homework_detail_problem_submit'], async () => {
  const { config } = UiContext.pdoc;
  if (config.type === 'submit_answer' || config.type === 'objective') return;
  const code = document.querySelector('textarea[name="code"]') as HTMLTextAreaElement | null;
  if (!code) return;
  new Editor($(code), {
    language: 'cpp',
    autoResize: false,
    autoLayout: true,
    lineNumbers: 'on',
    mouseWheelScrollSensitivity: 3,
  });
});

export default page;
