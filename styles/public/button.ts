/*!
 * Copyright (c) https://github.com/lutinglt
 *
 * See the NOTICE file distributed with this work for additional
 * information regarding copyright ownership.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { css, cssCombine, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";
import {
  basicButtonStyle,
  primaryButtonHoverStyle,
  primaryButtonStyle,
} from "@lutinglt/gitea-github-theme/styles/common";

// 普通按钮和主色调按钮
const baseButton = css`
  .ui.button {
    min-height: 30px;
    font-weight: 500;
    padding: 9px 16px;
    &.ui {
      gap: 8px;
    }
  }
  .ui.button:not(.primary):not(.red) svg {
    color: ${themeVars.color.text.light.num1};
  }
  /* 主色调按钮 */
  .ui.primary {
    &.button,
    /* 按钮组, PR 里的压缩合并按钮 */
    &.buttons .button {
      ${primaryButtonStyle}
      /* Forgejo paints a focused primary button with its blue accent; keep it green after a click. */
      &:focus {
        ${primaryButtonStyle}
      }
      &:hover {
        ${primaryButtonHoverStyle}
      }
      &:active {
        color: ${themeVars.github.button.primary.fgColor.rest};
        background-color: ${themeVars.github.button.primary.bgColor.active};
        border-color: ${themeVars.github.button.primary.borderColor.hover};
        box-shadow: ${themeVars.github.button.primary.shadow.selected};
      }
      svg {
        color: inherit;
      }
    }
    /* 按钮组整体有阴影 */
    &.buttons {
      box-shadow: ${themeVars.github.shadow.resting.small};
      .button {
        /* 按钮组里的按钮无阴影 */
        box-shadow: none;
      }
    }
  }
  .button.primary:not(.ui) {
    ${primaryButtonStyle}
    border: 1px solid ${themeVars.github.button.primary.borderColor.rest};
    &:focus {
      ${primaryButtonStyle}
    }
    &:hover {
      ${primaryButtonHoverStyle}
    }
    &:active {
      color: ${themeVars.github.button.primary.fgColor.rest};
      background-color: ${themeVars.github.button.primary.bgColor.active};
      border-color: ${themeVars.github.button.primary.borderColor.hover};
      box-shadow: ${themeVars.github.button.primary.shadow.selected};
    }
    svg {
      color: inherit;
    }
  }
  /* 主色调基本按钮和普通按钮一样 */
  /* 作者的关注按钮 */
  .ui.basic.primary.button {
    ${basicButtonStyle}
  }
  /* 普通按钮边框色不变 */
  .ui.basic.button,
  /* 仓库点星等数字标签按钮边框色不变 */
  .ui.labeled.button > .label {
    &:hover {
      border-color: ${themeVars.color.light.border};
    }
  }

  /* 普通按钮激活时背景色 */
  .ui.button:active,
  .ui.basic.buttons .button:active,
  .ui.basic.button:active,
  .ui.basic.buttons .active.button,
  .ui.basic.active.button,
  .ui.basic.buttons .active.button:hover,
  .ui.basic.active.button:hover {
    background-color: ${themeVars.github.button.default.bgColor.active};
  }

  /* Keyboard focus as GitHub draws it on every button: the button keeps its colours and gets a 2px ring in the focus
     outline colour, 2px inside its edge; a primary button also gets a white inner ring. Forgejo styles :focus like
     :hover, so a focused default button stayed painted as hovered, and drew a translucent 3px ring outside a primary
     or danger button and none around the others. */
  .ui.button:not(.primary, .red, .green):focus:not(:hover),
  .ui.basic.primary.button:focus:not(:hover) {
    background: ${themeVars.color.button};
    color: ${themeVars.color.text.self};
    border-color: ${themeVars.color.light.border};
  }
  :is(.button, .theme-control):focus-visible {
    outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
    outline-offset: -2px;
    box-shadow: none;
  }
  /* Forgejo removes the shadow of every Fomantic button inside a page with .page-content .ui.button { box-shadow: none
     !important }. Only an !important declaration can beat an !important one, so this is the theme's one !important on
     buttons: it gives an in-page primary button GitHub's resting and pressed shadows, and the inner ring below while focused, through
     --theme-primary-button-shadow. A button in a primary group has no shadow of its own, only the ring. */
  .page-content .ui.primary.button:not(.basic) {
    --theme-primary-button-shadow: ${themeVars.github.shadow.resting.small};
    &:active {
      --theme-primary-button-shadow: ${themeVars.github.button.primary.shadow.selected};
    }
  }
  .page-content :is(.ui.primary.button:not(.basic), .ui.primary.buttons .button) {
    box-shadow: var(--theme-primary-button-shadow, none) !important;
  }
  .ui.primary.button:not(.basic):focus-visible,
  .ui.primary.buttons .button:focus-visible,
  .button.primary:not(.ui):focus-visible {
    --theme-primary-button-shadow: inset 0 0 0 3px ${themeVars.github.fgColor.onEmphasis};
    box-shadow: var(--theme-primary-button-shadow);
  }
`;
// 绿色按钮
const greenButton = css`
  .ui.green.button,
  .ui.green.buttons .button {
    /* 覆盖默认的白色, 避免 Catppuccin 类似的主题下对比度太低 */
    color: ${themeVars.github.button.primary.fgColor.rest};
    box-shadow: ${primaryButtonStyle.boxShadow};
  }
`;
// 红色按钮
const redButton = css`
  .ui.red.button,
  .ui.basic.red.buttons .button,
  .ui.basic.red.button,
  .button.danger:not(.ui) {
    color: ${themeVars.github.button.danger.fgColor.rest};
    background-color: ${themeVars.github.button.danger.bgColor.rest};
    /* 一些按钮边框色为红色, 比如危险操作区, 统一为暗色边框和 github 一致 */
    border-color: ${themeVars.color.light.border};
    &:hover {
      color: ${themeVars.github.button.danger.fgColor.hover};
      background-color: ${themeVars.github.button.danger.bgColor.hover};
      border-color: ${themeVars.github.button.danger.borderColor.hover};
      box-shadow: ${themeVars.github.shadow.resting.small};
    }
    &:active {
      color: ${themeVars.github.button.danger.fgColor.hover};
      background-color: ${themeVars.github.button.danger.bgColor.active};
      border-color: ${themeVars.github.button.danger.borderColor.hover};
      box-shadow: ${themeVars.github.button.danger.shadow.selected};
    }
    /* Forgejo paints a focused red button dark red; GitHub keeps its rest colours. */
    &:focus:not(:hover) {
      color: ${themeVars.github.button.danger.fgColor.rest};
      background-color: ${themeVars.github.button.danger.bgColor.rest};
      border-color: ${themeVars.color.light.border};
    }
  }
`;
// Forgejo's grey buttons: Fomantic paints them a fixed #767676 with white text, which no theme variable reaches, so
// they read as disabled. GitHub has no grey button. Forgejo's merge form uses grey for a merge that adds no changes,
// which GitHub draws as a default button.
const greyButton = css`
  .ui.grey.button,
  .ui.grey.buttons .button {
    ${basicButtonStyle}
  }
`;

// Forgejo's newer default button (.secondary.button) keeps its rest colour on hover and press; GitHub's darkens.
const secondaryButton = css`
  .button.secondary:not(.ui) {
    &:hover {
      background: ${themeVars.color.hover.self};
    }
    &:active {
      background: ${themeVars.github.button.default.bgColor.active};
    }
  }
`;
/* Disabled buttons as GitHub draws them: in colours of their own at full opacity, without a shadow. Forgejo fades the
   rest colours with opacity: var(--opacity-disabled) !important; setting that variable on the button itself undoes the
   fading without an !important of the theme's. */
const disabledButton = css`
  .button:is(:disabled, .disabled),
  .ui.buttons .button.disabled,
  /* Basic and icon buttons set their colours with longer selectors. */
  :is(.ui.basic.button, .ui.basic.buttons .button, .ui.icon.button):is(:disabled, .disabled) {
    --opacity-disabled: 1;
    cursor: not-allowed;
    color: ${themeVars.github.button.default.fgColor.disabled};
    background: ${themeVars.github.button.default.bgColor.disabled};
    border-color: ${themeVars.github.button.default.borderColor.disabled};
    box-shadow: none;
    svg {
      color: inherit;
    }
  }
  .ui.primary.button:not(.basic):is(:disabled, .disabled),
  .ui.primary.buttons .button:is(:disabled, .disabled),
  .button.primary:not(.ui):is(:disabled, .disabled) {
    --theme-primary-button-shadow: none;
    box-shadow: none;
    color: ${themeVars.github.button.primary.fgColor.disabled};
    background: ${themeVars.github.button.primary.bgColor.disabled};
    border-color: ${themeVars.github.button.primary.borderColor.disabled};
  }
  :is(.ui.red.button, .ui.red.buttons .button, .ui.basic.red.button, .button.danger:not(.ui)):is(:disabled, .disabled) {
    color: ${themeVars.github.button.danger.fgColor.disabled};
    background: ${themeVars.github.button.danger.bgColor.disabled};
    border-color: ${themeVars.github.button.default.borderColor.disabled};
  }
`;

// 修复按钮高度
const fixButtonHeight = css`
  /* 修复一些主色调或者其他小按钮的高度避免过高 */
  .ui.small.buttons .button,
  .ui.ui.ui.ui.small.button {
    min-height: 26px;
    height: 32px;
  }
  /* 修复仓库页仓库操作按钮高度对齐和修正 */
  .repo-button-row .ui.button,
  .repo-button-row .clone-panel > input {
    min-height: 32px;
    height: 32px;
  }
  /* 修复因上面小按钮高度导致仓库星标克隆等按钮高度过高 */
  .repo-header {
    .ui.ui.ui.ui.small.compact.button,
    .ui.labeled.button > .label {
      height: 28px;
      min-height: 28px;
      line-height: 1.5;
    }
  }
  .ui.ui.ui.ui.small.button.compact .ui.tiny.buttons .button,
  .ui.ui.ui.ui.tiny.button {
    min-height: 20px;
  }
`;

const fixButton = css`
  /* 修复关注&派生 hover 意外点亮右侧 label 左边框 */
  .ui.ui.ui.ui.small.button {
    z-index: 0;
  }
  /* 代码复制按钮 */
  .ui.button.code-copy {
    padding: 4px 6px;
    min-height: 28px;
  }
`;

/* The "…" that unfolds a commit message's body, wherever a commit is shown: Forgejo's js-toggle-commit-body and the
   templates' latest-commit row, which renders the same Forgejo button. GitHub's invisible 28px icon button with the
   ellipsis octicon, drawn over Forgejo's "..." text. */
const commitBodyToggle = css`
  .ui.button:is(.js-toggle-commit-body, .repo-latest-commit-details) {
    position: relative;
    flex: none;
    box-sizing: border-box;
    width: 28px;
    min-width: 28px;
    height: 28px;
    min-height: 0;
    margin: 0;
    border: 1px solid transparent;
    border-radius: ${otherThemeVars.border.radius};
    background: transparent;
    box-shadow: none;
    color: ${themeVars.color.text.light.num1};
    font-size: 0;
    &:hover {
      background: ${themeVars.github.control.transparent.bgColor.hover};
    }
    &:active,
    &[aria-expanded="true"] {
      background: ${themeVars.github.control.transparent.bgColor.active};
    }
    &::before {
      content: "";
      position: absolute;
      inset: 5px;
      background: currentcolor;
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M0 5.75C0 4.784.784 4 1.75 4h12.5c.966 0 1.75.784 1.75 1.75v4.5A1.75 1.75 0 0 1 14.25 12H1.75A1.75 1.75 0 0 1 0 10.25ZM12 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2M7 8a1 1 0 1 0 2 0 1 1 0 0 0-2 0M4 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2'/%3E%3C/svg%3E");
    }
  }
`;

export default cssCombine(
  baseButton,
  greenButton,
  redButton,
  greyButton,
  secondaryButton,
  disabledButton,
  fixButtonHeight,
  fixButton,
  commitBodyToggle
);
