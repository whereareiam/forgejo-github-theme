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
import { activeItemAfterStyle } from "@lutinglt/gitea-github-theme/styles/common";

const button = css`
  /* 工单&PR标题右侧按钮 */
  .repository.view.issue .button-row > .ui.button {
    padding: 0 12px;
    height: 32px;
  }
`;

const babel = css`
  .issue-content-left {
    .badge {
      box-shadow: inset 0 0 0 1px ${themeVars.github.control.transparent.borderColor.active};
      /* 时间线打开状态标签 */
      &.tw-bg-green {
        color: ${themeVars.github.button.primary.fgColor.rest} !important;
        background-color: ${themeVars.github.bgColor.success.emphasis} !important;
      }
      /* 时间线关闭状态标签 */
      &.tw-bg-red {
        color: ${themeVars.github.button.primary.fgColor.rest} !important;
        background-color: ${themeVars.github.bgColor.done.emphasis} !important;
      }
      /* 时间线合并状态标签 */
      &.tw-bg-purple {
        color: ${themeVars.github.button.primary.fgColor.rest} !important;
        background-color: ${themeVars.github.bgColor.done.emphasis} !important;
      }
    }
  }
  /* 工单&PR状态标签 */
  .ui.label.issue-state-label {
    border-radius: 25px !important;
    &.green {
      color: ${themeVars.github.button.primary.fgColor.rest} !important;
      background-color: ${themeVars.github.bgColor.success.emphasis} !important;
      border-color: ${themeVars.github.bgColor.success.emphasis} !important;
      box-shadow: inset 0 0 0 1px ${themeVars.github.borderColor.success.emphasis};
    }
    &.red {
      color: ${themeVars.github.button.primary.fgColor.rest} !important;
      background-color: ${themeVars.github.bgColor.done.emphasis} !important;
      border-color: ${themeVars.github.bgColor.done.emphasis} !important;
      box-shadow: inset 0 0 0 1px ${themeVars.github.borderColor.done.emphasis};
    }
    &.purple {
      color: ${themeVars.github.button.primary.fgColor.rest} !important;
      background-color: ${themeVars.github.bgColor.done.emphasis} !important;
      border-color: ${themeVars.github.bgColor.done.emphasis} !important;
      box-shadow: inset 0 0 0 1px ${themeVars.github.borderColor.done.emphasis};
    }
  }
`;

// PR 分支标签, and GitHub's branch name on the branches page
const prBranch = css`
  .repository.view.issue .pull-desc code,
  #issue-list .branches .branch,
  .theme-branch-name {
    color: ${themeVars.github.fgColor.accent};
    background-color: ${themeVars.github.bgColor.accent.muted};
    border-radius: ${otherThemeVars.border.radius};
    font-family: var(--fonts-monospace);
    font-size: 12px;
    padding: 0 5px;
    line-height: 18px;
  }

  .repository.view.issue .pull-desc code {
    padding-top: 3px;
    padding-bottom: 3px;
    a:hover {
      text-decoration-line: none;
    }
  }
`;

// GitHub's Development section in the issue sidebar: the linked branch or tag under the heading.
const issueDevelopment = css`
  .issue-content-right .ui.dropdown.theme-issue-development {
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .issue-content-right .theme-issue-development-ref {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    color: ${themeVars.color.text.light.num1};
    font-size: 12px;
    line-height: 18px;
    > svg {
      flex: none;
    }
  }
`;

// "Assign to me" beside "No assignees", underlined as GitHub's inline "Assign yourself" link.
const assignMe = css`
  .issue-content-right .ui.assignees.list .select-assign-me {
    text-decoration: underline;
    text-underline-offset: 0.2rem;
  }
`;

const dropdown = css`
  .repository {
    /* Issue/PR 列表下的所有筛选菜单 */
    &.issue-list .ui.dropdown .menu, .ui.menu .ui.dropdown .menu,
    /* Issue/PR 详情下的右侧的上半部分选项菜单 */
    &.issue.view .issue-content-right .ui.dropdown .scrolling.menu {
      .item:hover:after {
        ${activeItemAfterStyle}
      }
    }
  }
`;

// 工单标题
const issueTitle = css`
  .page-content.repository.issue {
    .issue-title-header {
      .issue-title-meta {
        .issue-state-label {
          padding: 6px 9px !important;
        }
        .time-desc {
          color: ${themeVars.color.text.light.num1};
        }
      }
    }
  }
`;

/*
 * Forgejo's reactions partial (repo/issue/view_content/reactions) wherever it renders: under a description, a comment, a
 * review and a code comment. Forgejo draws it as a bar of square tabs below a divider, with the add-reaction button last
 * and only on hover; GitHub as a row of 28px pills, 4px apart, that starts with the add-reaction button. Forgejo sets
 * the divider, the tabs' padding and borders, the own reaction's colours and the picker's side with !important, so the
 * declarations that replace them are !important too. Forgejo styles the reactions of code comments again with a longer
 * selector, which each rule names beside the general one.
 */
const reactions = css`
  .repository .segment.reactions,
  .repository.view.issue .comment-list .comment-code-cloud .segment.reactions {
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    border-top: 0 !important;
    > .select-reaction > .menu {
      inset-inline: 0 auto !important;
    }
    /* Forgejo's own partial renders the button last; the template pack's renders it first, so Tab order agrees. */
    > .select-reaction:not(:first-child) {
      order: -1;
    }
  }
  .repository .segment.reactions .select-reaction:not(.active) a {
    display: flex;
  }
  /* With reactions, the button before them is the only one, as on GitHub; Forgejo's header keeps it otherwise. */
  .repository .comment-container:has(> .segment.reactions) > .comment-header .select-reaction,
  .repository .code-comment > .content:has(> .segment.reactions) > .header .select-reaction {
    display: none;
  }
  /* GitHub's description has its reactions 24px below the text, a comment 12px, both 16px above the bottom. */
  .repository .comment .comment-container > .ui.attached.segment.comment-body:has(+ .ui.attached.segment.reactions) {
    padding-bottom: 0;
  }
  .repository .comment .comment-container > .segment.reactions {
    padding: 12px 16px 16px;
  }
  .repository .comment.first .comment-container > .segment.reactions {
    padding-top: 24px;
  }

  /* Forgejo also squares the first tab's corner with .ui.label:first-of-type; every pill is a comment-reaction-button. */
  .repository .segment.reactions .ui.label.comment-reaction-button,
  .repository.view.issue .comment-list .comment-code-cloud .segment.reactions .ui.label {
    gap: 4px;
    height: 28px;
    padding: 0 8px !important;
    border: 1px solid ${themeVars.color.light.border} !important;
    border-radius: 9999px;
    color: ${themeVars.color.text.self};
    font-size: 12px;
    font-weight: 500;
    line-height: 18px;
  }
  /* The signed-in user's own reaction: Forgejo's active background, GitHub's blue border and default text colour. */
  .repository .segment.reactions .ui.label.basic.primary,
  .repository.view.issue .comment-list .comment-code-cloud .segment.reactions .ui.label.basic.primary {
    border-color: ${themeVars.github.borderColor.accent.emphasis} !important;
    color: ${themeVars.color.text.self} !important;
  }
  /* Hovered or pressed, every pill has Forgejo's hover background, GitHub's accent, and an own reaction drops its blue
     border, as GitHub's does. */
  .repository .segment.reactions .ui.label.basic.primary:hover,
  .repository.view.issue .comment-list .comment-code-cloud .segment.reactions .ui.label.basic.primary:hover {
    border-color: ${themeVars.color.light.border} !important;
  }
  .repository .segment.reactions .reaction {
    font-size: 12px;
    line-height: 18px;
  }
  .repository .segment.reactions .reaction-count {
    margin-inline-start: 0;
  }

  /* GitHub's add-reaction button: a 28px circle with the smiley, in the comment header and before the reactions. */
  .repository .ui.dropdown.select-reaction > a.add-reaction {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: 1px solid ${themeVars.color.light.border};
    border-radius: 9999px;
    background: ${themeVars.color.button};
    color: ${themeVars.color.text.light.num1};
    &:hover {
      background: ${themeVars.color.hover.self};
    }
    &:active {
      background: ${themeVars.github.button.default.bgColor.active};
    }
  }
`;

export default cssCombine(button, babel, prBranch, issueDevelopment, assignMe, dropdown, issueTitle, reactions);
