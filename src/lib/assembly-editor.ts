/** Add a coloured mirror without replacing the native text editor. */
import { createHighlighterCore } from 'shiki/core';
import { createOnigurumaEngine } from 'shiki/engine/oniguruma';
import { attachResizeGrip } from './resize-grip';
import { houseTheme, roleOf, ROLE_THEME } from './syntax-roles';
import theme from 'shiki/themes/github-dark.mjs';
import grammar from '../syntax/z80.tmLanguage.json';
import ca65Grammar from '../syntax/ca65.tmLanguage.json';
import basicGrammar from '../syntax/sinclair-basic.tmLanguage.json';
// assembly-editor.css is imported by each component that uses this, not here.
// A stylesheet that arrives with a lazily loaded module is dropped when the
// site's router swaps pages, and the cached module never brings it back.

const highlighter = createHighlighterCore({
  themes: [houseTheme, { ...theme, tokenColors: [
    ...(theme.tokenColors ?? []),
    { scope: 'comment', settings: { foreground: '#9ba7b4' } },
  ] }],
  langs: [{ ...ca65Grammar, name: 'ca65' }, { ...grammar, name: 'z80' }, { ...basicGrammar, name: 'sinclair-basic' }],
  engine: createOnigurumaEngine(import('shiki/wasm')),
});

export async function highlightAssemblyEditor(source: HTMLTextAreaElement, language: 'z80' | 'sinclair-basic' | 'ca65' = 'z80') {
  const hl = await highlighter;
  if (!source.isConnected || source.closest('.assembly-editor')) return;
  const lesson = !!source.closest('.unit-container, .lesson-machine') && !source.closest('.course-page');
  const wrapper = document.createElement('div');
  wrapper.className = 'assembly-editor';
  const mirror = document.createElement('pre');
  mirror.className = 'assembly-editor-colours';
  mirror.setAttribute('aria-hidden', 'true');
  if (lesson) wrapper.classList.add('lesson-editor');
  const focused = document.activeElement === source;
  const { selectionStart, selectionEnd, selectionDirection, scrollTop, scrollLeft } = source;
  source.before(wrapper);
  wrapper.append(mirror, source);
  // Moving a focused textarea blurs it. Enhancement can arrive between a
  // reader selecting text and typing, so restore focus before the next input.
  if (focused) {
    source.focus({ preventScroll: true });
    source.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
  }
  if (lesson) attachResizeGrip(source, wrapper);
  source.scrollTop = scrollTop;
  source.scrollLeft = scrollLeft;
  source.wrap = 'off';
  const syncScroll = () => {
    mirror.scrollTop = source.scrollTop;
    mirror.scrollLeft = source.scrollLeft;
  };
  const refresh = () => {
    const fragment = document.createDocumentFragment();
    const lines = hl.codeToTokens(source.value, { lang: language, theme: lesson ? ROLE_THEME : 'github-dark' }).tokens;
    lines.forEach((line, index) => {
      for (const token of line) {
        const span = document.createElement('span');
        span.textContent = token.content;
        if (lesson) {
          const role = roleOf(token.color);
          if (role) span.className = `hl-${role}`;
        } else {
          span.style.color = token.color ?? '#e6edf3';
        }
        fragment.append(span);
      }
      if (index < lines.length - 1) fragment.append('\n');
    });
    // A final blank line needs a glyph to occupy its normal line height.
    fragment.append(' ');
    mirror.replaceChildren(fragment);
    syncScroll();
  };
  // Inserting text of many lines can send an input event for each line, and
  // recolouring takes the whole listing, so do it once before the next paint.
  let queued = 0;
  source.addEventListener('input', () => {
    queued ||= requestAnimationFrame(() => { queued = 0; refresh(); });
  });
  source.addEventListener('scroll', syncScroll);
  refresh();
}
