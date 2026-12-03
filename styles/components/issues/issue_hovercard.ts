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

import { css, cssCombine, themeVars } from "@lutinglt/gitea-github-theme/core";

/*
 * The card that Forgejo shows when a link to an issue or pull request is hovered (ContextPopup.vue, mounted into a
 * tippy box), drawn as GitHub's hovercard: 360px wide and 16px inside, the repository and date, the title and number,
 * the state, a divider, the description, the labels.
 *
 * Forgejo writes the card as four paragraphs in #issue-info-popup: "repository on date" as one text node, the state
 * icon beside the title, the description as the raw, cut-off markdown that /issues/N/info returns, and the labels. The
 * card has no other markup, so the state sits where GitHub's pill sits through its position and not through its order.
 */
const hovercard = css`
  .tippy-box:has(#issue-info-popup) {
    width: 360px;
    max-width: calc(100vw - 16px) !important;
    border: 1px solid ${themeVars.color.light.border};
    border-radius: 6px;
    background-color: ${themeVars.color.menu};
    box-shadow: ${themeVars.github.shadow.floating.small};
    > .tippy-content {
      padding: 16px;
    }
  }
  #issue-info-popup {
    color: ${themeVars.color.text.light.num1};
    font-size: 14px;
    line-height: 17.5px;
    > p {
      margin: 0;
    }
    /* The repository and the date. */
    > p:nth-child(1) {
      font-size: 12px;
      line-height: 18px;
      > small {
        font-size: inherit;
      }
    }
    /* The title, in the primary colour and semibold, with its number muted; the state pill hangs under it. */
    > p:nth-child(2) {
      position: relative;
      margin-top: 8px;
      padding-bottom: 34px;
      font-size: 16px;
      line-height: 20px;
      overflow-wrap: anywhere;
      > strong {
        color: ${themeVars.color.text.self};
        font-weight: 600;
      }
      /* The state, as GitHub's small State label: a 26px pill, the icon 12px with 10px either side. Forgejo's card has
         the icon alone; the theme's script (components/repository/issue-hovercard) puts the icon and the word of the
         state in .theme-hovercard-state, which keeps the icon's colour classes. */
      > :is(svg, .theme-hovercard-state) {
        --hovercard-state: ${themeVars.github.bgColor.neutral.emphasis};
        position: absolute;
        bottom: 0;
        left: 0;
        box-sizing: content-box;
        border: 1px solid transparent;
        border-radius: 2em;
        background-color: var(--hovercard-state);
        color: ${themeVars.github.fgColor.onEmphasis} !important;
        &.green {
          --hovercard-state: ${themeVars.github.bgColor.success.emphasis};
        }
        &.red,
        &.purple {
          --hovercard-state: ${themeVars.github.bgColor.done.emphasis};
        }
        /* A closed pull request is red on GitHub, a closed issue purple. */
        &.octicon-git-pull-request-closed {
          --hovercard-state: ${themeVars.github.bgColor.danger.emphasis};
        }
      }
      > svg {
        width: 12px;
        height: 12px;
        min-width: 12px;
        min-height: 12px;
        padding: 6px 10px;
      }
      > .theme-hovercard-state {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 0 10px;
        font-size: 12px;
        font-weight: 500;
        line-height: 24px;
        > svg {
          width: 12px;
          height: 12px;
          min-width: 12px;
          min-height: 12px;
        }
      }
    }
    /* The description, under a divider that runs edge to edge. */
    > :nth-child(3) {
      margin: 16px -16px 0;
      padding: 16px 16px 0;
      border-top: 1px solid ${themeVars.color.light.border};
      overflow-wrap: anywhere;
      &:empty {
        display: none;
      }
    }
    > .labels-list {
      margin-top: 12px;
    }
  }
`;

export default cssCombine(hovercard);
