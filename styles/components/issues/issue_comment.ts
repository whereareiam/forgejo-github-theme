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
import { botLabelStyle, deleteHoverActiveStyle } from "@lutinglt/gitea-github-theme/styles/common";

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
      .context-dropdown {
        height: 28px;
        padding: 0 6px;
        border-radius: ${otherThemeVars.border.radius};
        &:hover {
          background-color: ${themeVars.github.control.transparent.bgColor.hover};
          box-shadow: inset 0 0 0 1px ${themeVars.github.control.transparent.borderColor.active};
        }
        &:active {
          background-color: ${themeVars.github.control.transparent.bgColor.active};
          box-shadow: inset 0 0 0 1px ${themeVars.github.control.transparent.borderColor.active};
        }
        a.context-menu {
          display: flex;
          align-items: center;
          &:hover {
            color: inherit;
          }
        }
        /* 评论菜单的删除按钮 */
        .menu .item.delete-comment {
          color: ${themeVars.color.red.self};
          ${deleteHoverActiveStyle}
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
export default cssCombine(comment, commentForm, prMerge);
