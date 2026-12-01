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

const actionHeader = css`
  .action-view-header.action-view-header {
    margin: 16px 0;
    .action-info-summary .ui.basic.button {
      font-size: 14px;
    }
    .action-summary {
      a:hover {
        text-decoration: inherit;
      }
      .ui.ui.ui.label {
        background-color: ${themeVars.github.bgColor.accent.muted};
        border-color: transparent;
        border-radius: ${otherThemeVars.border.radius};
        color: ${themeVars.github.fgColor.accent};
        a {
          font-family: var(--fonts-monospace);
          font-weight: 400;
          opacity: 1;
          &:hover {
            text-decoration: underline;
          }
        }
      }
    }
  }
`;

const jobList = css`
  .action-view-left.action-view-left.action-view-left {
    margin-right: 28px;
    min-width: 224px;
    max-width: 18vw;
    /* GitHub stacks its 32px job rows with no space between them. */
    .job-brief-list {
      gap: 0;
    }
    .job-brief-item.job-brief-item {
      border-radius: ${otherThemeVars.border.radius} !important;
      line-height: 20px;
      /* GitHub keeps its rows 8px in from both sides of the sidebar. */
      margin: 0 8px;
      padding: 6px 8px;
      position: relative;
      &:hover {
        background-color: ${themeVars.color.console.hoverBg};
      }
      &.selected::after {
        background: ${themeVars.github.borderColor.accent.emphasis};
        border-radius: ${otherThemeVars.border.radius};
        content: "";
        height: 24px;
        left: -8px;
        position: absolute;
        top: calc(50% - 12px);
        width: 4px;
      }
      .job-brief-item-left {
        align-items: center;
        display: flex;
      }
      .job-brief-rerun {
        color: ${themeVars.color.console.fg.subtle} !important;
        display: none;
        &:hover {
          color: ${themeVars.color.text.self} !important;
        }
      }
      .step-summary-duration {
        color: ${themeVars.color.console.fg.subtle};
        font-size: 12px;
      }
      &:hover .job-brief-rerun {
        display: inline-block;
      }
    }
  }
`;

/* GitHub lists a run's artifacts on its summary with a muted icon and an invisible trash button; Forgejo lists them
   under the jobs, so they take the sidebar's 32px rows and its 12px muted section heading. */
const artifactList = css`
  .action-view-left.action-view-left.action-view-left .job-artifacts {
    .job-artifacts-title {
      border-top: 1px solid ${themeVars.color.light.border};
      color: ${themeVars.color.text.light.num1};
      font-size: 12px;
      line-height: 18px;
      margin: 8px 0 6px;
      padding: 14px 16px 0;
    }
    .job-artifacts-list {
      margin: 0;
      padding: 0;
    }
    .job-artifacts-item {
      align-items: center;
      border-radius: ${otherThemeVars.border.radius};
      color: ${themeVars.color.text.light.num1};
      display: flex;
      font-size: 14px;
      gap: 8px;
      line-height: 20px;
      margin: 0 8px;
      min-height: 32px;
      padding: 0;
      /* An expired artifact is plain text, as Forgejo no longer offers its download. */
      > div,
      .job-artifacts-link {
        align-items: center;
        display: flex;
        flex: 1;
        gap: 8px;
        min-width: 0;
        overflow-wrap: anywhere;
        padding: 6px 8px;
      }
      .job-artifacts-link {
        border-radius: ${otherThemeVars.border.radius};
        color: ${themeVars.color.text.self};
        text-decoration: none;
        &:focus-visible {
          outline: 2px solid ${themeVars.color.primary.self};
          outline-offset: -2px;
        }
      }
      &:has(.job-artifacts-link):hover {
        background-color: ${themeVars.github.control.transparent.bgColor.hover};
      }
      .job-artifacts-icon {
        color: ${themeVars.color.text.light.num1} !important;
        flex-shrink: 0;
        padding: 0;
      }
      .job-artifacts-delete {
        align-items: center;
        border-radius: ${otherThemeVars.border.radius};
        cursor: pointer;
        display: flex;
        flex-shrink: 0;
        height: 28px;
        justify-content: center;
        margin-right: 2px;
        width: 28px;
        &:hover {
          background-color: ${themeVars.github.control.transparent.bgColor.hover};
          .job-artifacts-icon {
            color: ${themeVars.color.text.self} !important;
          }
        }
        &:active {
          background-color: ${themeVars.github.control.transparent.bgColor.active};
        }
      }
    }
  }
`;

const jobListMobile = css`
  @media (max-width: 767.98px) {
    .action-view-left.action-view-left.action-view-left {
      max-width: none;
    }
  }
`;

export default cssCombine(actionHeader, jobList, artifactList, jobListMobile);
