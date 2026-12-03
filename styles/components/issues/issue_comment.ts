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
import { botLabelStyle } from "@lutinglt/gitea-github-theme/styles/common";

// 评论
const comment = css`
  .comment .comment-container {
    img.ui.avatar {
      border-radius: 9999px;
    }
    /* 去除评论标题左侧指向头像的小箭头 */
    .comment-header,
    &:target .comment-header {
      &:before,
      &:after {
        display: none;
      }
    }
    /* 评论焦点样式 */
    &:target {
      .comment-container {
        border-color: ${themeVars.github.borderColor.accent.emphasis} !important;
        box-shadow: 0 0 0 1px ${themeVars.color.primary.self} !important;
      }
    }
    .comment-header {
      padding: 4px 4px 4px 16px;
      min-height: 38px;
      .comment-header-left {
        /* bot 标签 */
        .ui.basic.label {
          ${botLabelStyle}
        }
        a:has(relative-time) {
          text-decoration: underline;
        }
        /* 已编辑按钮 */
        .content-history-menu {
          color: ${themeVars.color.text.light.num1} !important;
          .menu .item {
            font-size: 12px;
            .ui.avatar {
              height: 20px;
              width: 20px;
            }
          }
        }
      }
    }
    .comment-header-right {
      > .item,
      > .label {
        color: ${themeVars.color.text.light.num1};
      }
      > .ui.label {
        background-color: initial;
        font-size: 12px;
        height: 20px;
        padding: 0 6px;
      }
    }
  }
`;

/** One of Octicons' 16px glyphs as a mask image; the menu row paints it in its icon colour. */
const octicon = (path: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='${path}'/></svg>`)}")`;

/* The "…" menu of a comment, of an issue or pull request description and of a review comment: Forgejo's own
   <details class="dropdown"> from repo/issue/view_content/context_menu.tmpl. GitHub's comment menu is an ActionMenu:
   a 28px invisible trigger, a 12px-round floating panel 4px below it with 32px rows of a muted 16px icon and 14px
   text, full-width dividers between its groups and a red Delete. Forgejo's rows have no icons, so each row's action
   names its Octicon here, and GitHub's divider between "Quote reply" and "Reference in a new issue" is drawn above
   the latter, so installs without the templates get the whole menu. */
const commentMenu = css`
  .comment-header-right > details.dropdown {
    /* Forgejo's row height and inset, which grow on touch screens; GitHub keeps its 32px rows there. */
    --dropdown-item-min-height: 32px;
    --dropdown-padding-inline: 8px;
    > summary {
      width: 28px;
      height: 28px;
      padding: 0;
      border-radius: ${otherThemeVars.border.radius};
      color: ${themeVars.color.text.light.num1};
      &:hover {
        background: ${themeVars.github.control.transparent.bgColor.hover};
      }
      &:active {
        background: ${themeVars.github.control.transparent.bgColor.active};
      }
      &:focus-visible {
        outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
        outline-offset: -2px;
      }
    }
    &[open] > summary {
      background: ${themeVars.github.control.transparent.bgColor.active};
    }
    > .content {
      width: max-content;
      min-width: 192px;
      margin-top: 4px;
      padding: 8px;
      border: 0;
      border-radius: 12px;
      background: ${themeVars.color.menu};
      box-shadow: ${themeVars.github.shadow.floating.small};
      hr,
      > ul > li:has(> .reference-issue)::before {
        height: 1px;
        margin: 7px -8px 8px;
        border: 0;
        background: ${themeVars.color.secondary.alpha.num70};
      }
      > ul > li:has(> .reference-issue)::before {
        content: "";
        display: block;
      }
      > ul > li {
        border-radius: ${otherThemeVars.border.radius};
      }
      > ul > li > :is(a, button) {
        gap: 8px;
        border-radius: ${otherThemeVars.border.radius};
        color: ${themeVars.color.text.self};
        font-size: 14px;
        line-height: 20px;
        &::before {
          content: "";
          flex: none;
          width: 16px;
          height: 16px;
          background: ${themeVars.color.text.light.num1};
          mask: none center / 16px no-repeat;
        }
        &[data-clipboard-text-type="url"]::before {
          mask-image: ${octicon(
            "m7.775 3.275 1.25-1.25a3.5 3.5 0 1 1 4.95 4.95l-2.5 2.5a3.5 3.5 0 0 1-4.95 0 .75.75 0 0 1 .018-1.042.75.75 0 0 1 1.042-.018 2 2 0 0 0 2.83 0l2.5-2.5a2.002 2.002 0 0 0-2.83-2.83l-1.25 1.25a.75.75 0 0 1-1.042-.018.75.75 0 0 1-.018-1.042m-4.69 9.64a2 2 0 0 0 2.83 0l1.25-1.25a.75.75 0 0 1 1.042.018.75.75 0 0 1 .018 1.042l-1.25 1.25a3.5 3.5 0 1 1-4.95-4.95l2.5-2.5a3.5 3.5 0 0 1 4.95 0 .75.75 0 0 1-.018 1.042.75.75 0 0 1-1.042.018 2 2 0 0 0-2.83 0l-2.5 2.5a2 2 0 0 0 0 2.83"
          )};
        }
        &[data-clipboard-target]::before {
          mask-image: ${octicon(
            "M14.85 3c.63 0 1.15.52 1.14 1.15v7.7c0 .63-.51 1.15-1.15 1.15H1.15C.52 13 0 12.48 0 11.84V4.15C0 3.52.52 3 1.15 3ZM9 11V5H7L5.5 7 4 5H2v6h2V8l1.5 1.92L7 8v3Zm2.99.5L14.5 8H13V5h-2v3H9.5Z"
          )};
        }
        &.quote-reply::before {
          mask-image: ${octicon(
            "M1.75 2.5h10.5a.75.75 0 0 1 0 1.5H1.75a.75.75 0 0 1 0-1.5m4 5h8.5a.75.75 0 0 1 0 1.5h-8.5a.75.75 0 0 1 0-1.5m0 5h8.5a.75.75 0 0 1 0 1.5h-8.5a.75.75 0 0 1 0-1.5M2.5 7.75v6a.75.75 0 0 1-1.5 0v-6a.75.75 0 0 1 1.5 0"
          )};
        }
        &.reference-issue::before {
          mask-image: ${octicon(
            "M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0M1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0"
          )};
        }
        &.edit-content::before {
          mask-image: ${octicon(
            "M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61Zm.176 4.823L9.75 4.81l-6.286 6.287a.25.25 0 0 0-.064.108l-.558 1.953 1.953-.558a.25.25 0 0 0 .108-.064Zm1.238-3.763a.25.25 0 0 0-.354 0L10.811 3.75l1.439 1.44 1.263-1.263a.25.25 0 0 0 0-.354Z"
          )};
        }
        &.delete-comment::before {
          mask-image: ${octicon(
            "M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75M4.496 6.675l.66 6.6a.25.25 0 0 0 .249.225h5.19a.25.25 0 0 0 .249-.225l.66-6.6a.75.75 0 0 1 1.492.149l-.66 6.6A1.75 1.75 0 0 1 10.595 15h-5.19a1.75 1.75 0 0 1-1.741-1.575l-.66-6.6a.75.75 0 1 1 1.492-.15M6.5 1.75V3h3V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25"
          )};
        }
        &[href*="/report_abuse?"]::before {
          mask-image: ${octicon(
            "M0 1.75C0 .784.784 0 1.75 0h12.5C15.216 0 16 .784 16 1.75v9.5A1.75 1.75 0 0 1 14.25 13H8.06l-2.573 2.573A1.458 1.458 0 0 1 3 14.543V13H1.75A1.75 1.75 0 0 1 0 11.25Zm1.75-.25a.25.25 0 0 0-.25.25v9.5c0 .138.112.25.25.25h2a.75.75 0 0 1 .75.75v2.19l2.72-2.72a.75.75 0 0 1 .53-.22h6.5a.25.25 0 0 0 .25-.25v-9.5a.25.25 0 0 0-.25-.25Zm7 2.25v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 1.5 0M9 9a1 1 0 1 1-2 0 1 1 0 0 1 2 0"
          )};
        }
      }
      /* GitHub marks the row the keyboard is on with the focus ring alone, where Forgejo shades it. */
      > ul > li:focus-within > :is(a, button) {
        background: none;
      }
      > ul > li > :is(a, button):focus-visible {
        outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
        outline-offset: 0;
      }
      > ul > li > :is(a, button):hover {
        background: ${themeVars.github.control.transparent.bgColor.hover};
      }
      > ul > li > :is(a, button):active {
        background: ${themeVars.github.control.transparent.bgColor.active};
      }
      > ul > li > .delete-comment {
        color: ${themeVars.color.red.self};
        &::before {
          background: currentcolor;
        }
        &:hover {
          background: ${themeVars.github.control.danger.bgColor.hover};
          color: ${themeVars.github.control.danger.fgColor.hover};
        }
        &:active {
          background: ${themeVars.github.control.danger.bgColor.active};
          color: ${themeVars.github.control.danger.fgColor.hover};
        }
      }
    }
  }
`;

// 评论书写框
const commentForm = css`
  .repository .comment.form .content .segment {
    &::before,
    &::after {
      display: none;
    }
  }
`;

// PR 界面的 PR 操作评论
const prMerge = css`
  /* GitHub hangs the merge method menu from the caret, its right edge on the caret's, with the 4px gap every menu
     has; Forgejo hangs it from the whole button group's left edge. The 1px offsets step past the caret's border. From
     768px the menu hangs from the caret. On a phone it stays on the group's left edge, where Forgejo's merge box
     puts the group and a 320px menu fits; the theme's pull request overview, with the caret at the right, hangs it
     from the caret there too (pull-review.css). Forgejo's merge form, in its merge box or the theme's pull request
     overview. */
  .repository.view.issue .merge-button > .ui.dropdown.icon.button {
    @media (min-width: 768px) {
      position: relative;
      > .menu {
        inset: calc(100% + 1px) -1px auto auto;
      }
    }
    > .menu {
      width: min(320px, calc(100vw - 32px));
    }
    /* A method's name wraps instead of running out of the 320px menu, as GitHub's do. Forgejo pads the name by
       0.8rem and not its row, but the theme's menus pad every row by GitHub's 6px 8px, so the name takes no padding
       of its own and a one-line row is GitHub's 32px, not both paddings' 54px. */
    > .menu > .item > .action-text {
      padding: 0;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
  .repository.view.issue .comment-list .timeline-item.comment.merge.box {
    /* 头像 */
    .timeline-avatar.text {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: ${themeVars.github.button.primary.fgColor.rest} !important;
      border-radius: ${otherThemeVars.border.radius};
      /* 操作评论边框 */
      + .content > .ui.segment {
        border-width: 1px;
        border-color: ${themeVars.color.light.border};
      }
      svg {
        width: 24px;
        height: 24px;
      }
      &.grey {
        background-color: ${themeVars.color.text.light.num1};
      }
      &.green {
        background-color: ${themeVars.github.bgColor.success.emphasis};
      }
      &.purple {
        background-color: ${themeVars.github.bgColor.done.emphasis};
      }
      &.yellow {
        background-color: ${themeVars.github.bgColor.attention.emphasis};
      }
      &.red {
        background-color: ${themeVars.github.bgColor.danger.emphasis};
      }
    }
    > .content {
      > .ui.segment::before,
      > .ui.segment::after {
        display: none;
      }
      /* 合并信息和操作 */
      .merge-section {
        /* 检查状态 */
        .commit-status-header {
          padding: 16px;
          font-size: 16px;
          font-weight: 600;
          .btn {
            color: ${themeVars.color.text.light.num1} !important;
            font-size: 14px;
            font-weight: 400;
          }
        }
        /* Forgejo lists the changed protected files under their row as a bulleted list. GitHub's list of files in
           the merge box, as far as Forgejo's markup allows (it has no file icon): 33px rows right under the title,
           each path in 12px/20px monospace, starting where the row's text starts after its 16px icon and
           Forgejo's 0.25rem gap. */
        > ul {
          margin: 0;
          padding-inline-start: calc(16px + 0.25rem);
          list-style: none;
          > li {
            padding: calc((33px - 20px) / 2) 0;
            font-family: var(--fonts-monospace);
            font-size: 12px;
            line-height: 20px;
            overflow-wrap: anywhere;
          }
        }
      }
    }
  }
`;
export default cssCombine(comment, commentMenu, commentForm, prMerge);
