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

// 时间线
const timeline = css`
  .repository.view.issue {
    .comment-list {
      /* The timeline line, as GitHub draws it: every entry draws the line down its own full height, 2px wide at the
         entry's start, and the entries touch, so the pieces join into one line from the first entry to the last.
         Badges, avatars and boxes paint over it. The entries are what comes before #insert-timeline, where Forgejo
         adds new comments; the merge box, the comment form and notices after it are not part of the timeline, so the
         line ends at the last entry. Forgejo's own line, a ::before on the timeline,
         would run on behind them. A layout places the line by two lengths from the timeline's content edge: the
         line's (--timeline-line-start) and each entry's own (--timeline-entry-start), which is also the entry's
         margin, so the two cannot drift apart. */
      .timeline {
        --timeline-line-start: 16px;
        &::before {
          display: none;
        }
        > .timeline-item {
          --timeline-entry-start: 16px;
          margin-inline-start: var(--timeline-entry-start);
        }
        /* A review: its entries start on the line, as an event does, and its comment box at the timeline's edge. */
        > .timeline-item-group {
          --timeline-entry-start: 0px;
          > .timeline-item {
            margin-inline-start: var(--timeline-line-start);
          }
        }
        > :is(.timeline-item, .timeline-item-group):not([id="insert-timeline"] ~ *)::before {
          content: "";
          position: absolute;
          inset-inline-start: calc(var(--timeline-line-start) - var(--timeline-entry-start));
          top: 0;
          bottom: 0;
          width: 2px;
          background-color: ${themeVars.color.timeline};
          z-index: -1;
        }
        /* Stop the line at the last comment's border, before the space above the editor. */
        > .timeline-item.comment:has(+ [id="insert-timeline"]) {
          padding-bottom: 0;
        }
        /* Forgejo puts its timeline and entries on the page's edge on phones. */
        @media (max-width: 767.98px) {
          --timeline-line-start: 0px;
          > .timeline-item {
            --timeline-entry-start: 0px;
          }
        }
      }
      .timeline-item-group {
        position: relative;
      }
      .timeline-item,
      .timeline-item-group {
        padding: 12px 0;
        /* Forgejo's .text.grey forces --color-text-light, the default text colour here, so the sentence redefines it
           to GitHub's muted colour. */
        > .text.grey.muted-links {
          --color-text-light: ${themeVars.color.text.light.num1};
          /* What Forgejo's translations set in <b>, such as a milestone or a title, keeps the default text colour. */
          b,
          b a {
            color: ${themeVars.color.text.self};
          }
          /* GitHub underlines the time and never breaks it across lines. */
          a:has(relative-time) {
            text-decoration: underline;
          }
          relative-time {
            white-space: nowrap;
          }
        }
        /* 事件 */
        &.event {
          /* GitHub's event row: a 32px badge 8px from the top, the sentence 13px from the top in 21px lines, 8px below
             the last line, and at least the badge's 48px. The badge is taken out of the flow, so the avatar and the
             sentence wrap as one text and a second line starts under the avatar. An event starts on the timeline line,
             so the badge is centred on it 15px before the event, as on GitHub, and keeps its place 5px above the
             sentence, also where Forgejo takes the padding off the first event of a review. */
          min-height: 48px;
          padding: 13px 0 8px 23px;
          > .badge {
            position: absolute;
            inset-inline-start: -15px;
            width: 32px;
            height: 32px;
            margin: -5px 0 0;
          }
          > a.avatar > img.ui.avatar {
            width: 16px;
            height: 16px;
            margin-inline-end: 4px;
          }
          /* On the baseline, not Forgejo's middle, which makes every line taller than 21px. */
          > .text {
            line-height: 21px;
            vertical-align: baseline;
          }
          /* A review's 40px avatar in the gutter of Forgejo's own layout, 72px before the event, centred on the badge,
             with or without a comment. The template pack has no gutter and puts it beside the name (comments.tmpl). Like the badge it keeps its place from the sentence's line, not from the event's edge,
             so it stays there where Forgejo takes the padding off the first event of a review, and not 48px lower,
             where Forgejo's offset puts it beside a review's comment. */
          > .timeline-avatar {
            inset-inline-start: -72px;
            margin-top: -9px;
          }
          /* bot 标签 */
          > .text.grey.muted-links .ui.basic.label {
            ${botLabelStyle}
          }
          /* A title change: GitHub strikes the old title through and sets both titles in the sentence's weight, where
             Forgejo's translation (and the theme's GitHub wording, which reuses its markup) puts them in <b>. Forgejo's
             markup tells this event apart only by its pencil badge. */
          &:has(> .badge > .octicon-pencil) > .text b {
            font-weight: inherit;
          }
          /* A milestone or project: GitHub links it in the sentence's weight and underlines the link, where Forgejo's
             translations put it in <b>. People stay bold, as on GitHub, so only these badges' events change. */
          &:has(> .badge > :is(.octicon-milestone, .octicon-project)) > .text b {
            font-weight: inherit;
            a {
              text-decoration: underline;
            }
          }
          /* A deleted branch, a changed target branch or an issue's reference: GitHub's ref pill (.commit-ref) for every
             name Forgejo's translations put in <b>. Forgejo's markup tells these events apart from others only by the
             branch badge. A changed reference keeps its strike-through. */
          &:has(> .badge > .octicon-git-branch) > .text b {
            display: inline-block;
            padding: 0 4px;
            border-radius: ${otherThemeVars.border.radius};
            background-color: ${themeVars.github.bgColor.accent.muted};
            color: ${themeVars.color.text.light.num1};
            font: 0.85em/1.8 var(--fonts-monospace);
            white-space: nowrap;
          }
          .badge {
            border: 2px solid ${themeVars.color.body};
          }
          /* 仅匹配只有 badge */
          [class="badge"] {
            background-color: ${themeVars.github.control.bgColor.rest};
            svg {
              color: ${themeVars.color.text.light.num1};
            }
          }
        }
        /* 提交 */
        &.commits-list {
          /* 每个提交之间的间隔 */
          .flex-text-block {
            padding-top: 4px;
          }
          .badge svg {
            color: ${themeVars.color.text.light.num1};
          }
          /* Forgejo's 34px commit badge, centred on the timeline line 15px into the list instead of on Forgejo's own
             line 2px further out; the commit text keeps its place. */
          .badge.badge-commit {
            margin-inline: -31px 6px;
          }
          /* 仅覆盖左侧 commit 不覆盖右侧 SHA */
          a.muted {
            font-size: 12px;
            color: ${themeVars.color.text.light.num1};
            text-decoration-line: underline;
            &:hover {
              color: ${themeVars.color.primary.self};
            }
          }
        }
      }
    }
  }
`;

export default cssCombine(timeline);
