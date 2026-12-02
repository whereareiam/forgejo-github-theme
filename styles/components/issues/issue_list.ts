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

import { css, cssCombine, extractVarName, otherThemeVars, themeVars } from "@lutinglt/gitea-github-theme/core";

// 工单&PR 列表
const issueList = css`
  .page-content.repository.milestone-issue-list,
  .page-content.repository.issue-list {
    ${extractVarName(otherThemeVars.checkbox.size)}: 16px;
    /* 头部筛选菜单栏 */
    .issue-list-toolbar {
      align-items: center;
      align-content: center;
      background-color: ${themeVars.color.box.header};
      border: 1px solid ${themeVars.color.light.border};
      border-bottom: 0;
      border-top-left-radius: ${otherThemeVars.border.radius};
      border-top-right-radius: ${otherThemeVars.border.radius};
      /* Forgejo wraps the bar when its contents do not fit, at any width; it grows with them. */
      min-height: 48px;
      padding: 8px;
      margin-top: 16px;
      .issue-list-toolbar-left {
        /* 复选框 */
        input {
          margin: 0 8px !important;
        }
        > .ui.compact.menu {
          align-items: center;
          border: 0;
          > .item {
            background: unset !important;
            border-radius: ${otherThemeVars.border.radius};
            color: ${themeVars.color.text.light.num1};
            padding: 0px 8px;
            height: 30px;
            &:before {
              display: none;
            }
            &:hover {
              background: ${themeVars.github.control.transparent.bgColor.hover} !important;
            }
            &.active {
              color: ${themeVars.color.text.self};
              font-weight: 700;
            }
          }
        }
      }
      .issue-list-toolbar-right > .ui.menu {
        align-items: center;
        /* The bar's controls: the filters and, while issues are ticked, the bulk actions (#issue-actions) in their
           place. GitHub draws both as the same invisible buttons (Primer's ListFilterButton): muted 14px text of normal
           weight on a 21px line; the hover background, the pressed one also while the menu is open, where the text takes the
           default colour; the focus ring inside the button; and the disabled colour, at full opacity, when there is
           nothing to choose. */
        > :is(.item, .ui.button.issue-action) {
          background: transparent;
          color: ${themeVars.color.text.light.num1};
          font-weight: 400;
          line-height: 21px;
          &:hover {
            background: ${themeVars.github.control.transparent.bgColor.hover};
          }
          &:active,
          &.active {
            background: ${themeVars.github.control.transparent.bgColor.active};
          }
          &.active {
            color: ${themeVars.color.text.self};
          }
          &:focus-visible {
            outline: 2px solid ${themeVars.github.borderColor.accent.emphasis};
            outline-offset: -2px;
          }
          &:is(.disabled, :disabled) {
            background: transparent;
            color: ${themeVars.github.fgColor.disabled};
            opacity: 1;
          }
        }
        /* Forgejo's close, reopen and delete actions are outlined buttons; they lose the outline and its shadow to look
           like the filters beside them. Delete keeps the danger colour, GitHub's for a destructive action. */
        > .ui.button.issue-action {
          min-height: 0;
          height: 32px;
          padding: 0 12px;
          border-color: transparent;
          box-shadow: none;
          &[data-action="delete"] {
            color: ${themeVars.color.red.self};
          }
        }
      }
      img.ui.avatar {
        border-radius: 9999px;
      }
    }
  }
  /* 里程碑详细页面的 Issue 列表 */
  .page-content.repository.milestone-issue-list,
  /* 顶部仪表板的 Issue 列表 */
  .page-content.dashboard.issues,
  /* 用户订阅的 Issue 列表 */
  .page-content.user.notification,
  /* 仓库 Issue 列表 */
  .page-content.repository.issue-list {
    #issue-list {
      border: 1px solid ${themeVars.color.light.border};
      border-bottom-left-radius: ${otherThemeVars.border.radius};
      border-bottom-right-radius: ${otherThemeVars.border.radius};
      img.ui.avatar {
        border-radius: 9999px;
      }
    }
  }
`;

// 置顶 Issue
const issuePins = css`
  #issue-pins {
    gap: 12px;
    margin-bottom: 16px;
    .issue-card {
      padding: 16px 12px;
      .content {
        .issue-card-title {
          font-size: 16px;
          font-weight: 600;
        }
        svg {
          color: ${themeVars.color.text.light.num1};
          height: 100%;
          margin-right: 3px;
        }
        .meta {
          font-size: 12px;
          padding-top: 4px;
        }
      }
      .issue-card-bottom {
        display: none;
      }
    }
    img.ui.avatar {
      border-radius: 9999px;
    }
  }
`;

const issueRows = css`
  :is(
    .page-content.repository.milestone-issue-list,
    .page-content.dashboard.issues,
    .page-content.user.notification,
    .page-content.repository.issue-list
  ) {
    & #issue-list > .flex-item {
      align-items: center;
      min-height: 64px;
      padding: 0;
    }

    & #issue-list > .flex-item:last-child {
      border-bottom-left-radius: ${otherThemeVars.border.radius};
      border-bottom-right-radius: ${otherThemeVars.border.radius};
    }

    & #issue-list > .flex-item:hover {
      background-color: ${themeVars.color.hover.opaque};
    }

    & #issue-list > .flex-item:has(:checked) {
      background-color: ${themeVars.github.bgColor.accent.muted};
    }

    & #issue-list > .flex-item > .flex-item-icon {
      align-self: flex-start;
      margin-top: 14px;
      margin-left: 16px;
    }

    & #issue-list > .flex-item > .flex-item-icon > input.issue-checkbox {
      margin-right: 8px !important;
    }

    & #issue-list > .flex-item > .flex-item-main {
      gap: 4px;
    }

    & #issue-list > .flex-item > .flex-item-main > .flex-item-header {
      padding-top: 8px;
    }

    /* Forgejo colours the tracked time and comment count with .text.grey, forced to --color-text-light, which is the
       default text colour here; GitHub shows them in 12px muted text. Forgejo puts them in the title line, the
       templates in a column of their own (styles/pages/issue-list.css). */
    & #issue-list > .flex-item .flex-item-trailing {
      ${extractVarName(themeVars.color.text.light.self)}: ${themeVars.color.text.light.num1};
      font-size: 12px;
    }

    & #issue-list .flex-item-header > .flex-item-trailing {
      margin-right: 32px;
    }

    /* GitHub colours a row's title with the accent on hover, where Forgejo keeps the text colour. */
    & #issue-list .flex-item-title > a.issue-title:hover {
      color: ${themeVars.github.fgColor.accent};
    }

    & #issue-list > .flex-item > .flex-item-main > .flex-item-body {
      font-size: 12px;
      padding-bottom: 8px;
    }
  }
`;

// Repository lists share one row layout; legacy dashboard rows retain their spacing.
const repositoryRows = css`
  .page-content.repository.issue-list:is(.github-issues, .github-pull-list) {
    & #issue-list > .flex-item {
      align-items: flex-start;
      padding: 8px 16px 10px;
      gap: 8px;
    }
    & #issue-list > .flex-item > .flex-item-icon {
      display: flex;
      margin: 0;
      padding-top: 6px;
      gap: 12px;
    }
    & #issue-list > .flex-item > .flex-item-icon > input.issue-checkbox {
      margin: 0 !important;
      flex-shrink: 0;
    }
    & #issue-list > .flex-item > .flex-item-main {
      gap: 0;
    }
    & #issue-list > .flex-item > .flex-item-main > .flex-item-header {
      padding: 0;
      min-height: 24px;
    }
    & #issue-list > .flex-item > .flex-item-main > .flex-item-body {
      padding: 0;
      line-height: 18px;
    }
    & #issue-list .labels-list {
      line-height: 18px;
    }
    & #issue-list .labels-list > a {
      display: inline-flex;
    }
    @media (max-width: 767.98px) {
      & #issue-list > .flex-item {
        padding: 12px;
      }
    }
  }
`;

// Forgejo's own meta line: "#8 · opened yesterday by user", the author dotted as GitHub's (#216). The author is the
// link after the index in Forgejo's sentence; the templates' meta line nests it deeper and is styled in
// styles/pages/issue-list.css.
const metaLine = css`
  #issue-list .issue-meta .index::after {
    content: " ·";
  }
  #issue-list .issue-meta > span:first-child > a:not(.index) {
    text-decoration: underline dotted;
    text-underline-offset: 2px;
  }
`;

export default cssCombine(issueList, issuePins, issueRows, repositoryRows, metaLine);
