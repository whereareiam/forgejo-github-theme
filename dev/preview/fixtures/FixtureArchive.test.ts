import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { FixtureActionLog } from "./database/FixtureActionLog.ts";
import { FixtureArchive } from "./FixtureArchive.ts";

const archive = new FixtureArchive(fileURLToPath(new URL("../../fixtures", import.meta.url)));
const owners = archive.owners();
const users = new Set(owners.users.map(user => user.login));
/** Forgejo's default `[ui] REACTIONS`, which the preview keeps. */
const REACTIONS = ["+1", "-1", "laugh", "hooray", "confused", "heart", "rocket", "eyes"];
const ownerNames = new Set([...users, ...owners.organizations.map(organization => organization.name)]);

it("declares team members as users", () => {
  for (const organization of owners.organizations)
    for (const team of organization.teams) for (const member of team.members) expect(users, member).toContain(member);
});

describe.each(archive.repositories().map(fixture => [fixture.name, fixture] as const))(
  "fixture %s",
  (_name, fixture) => {
    const description = fixture.description();
    const history = fixture.history();
    const commits = new Set(history.commits.map(commit => commit.id));
    const branches = new Set(history.commits.map(commit => commit.branch));

    it("is named after its owner and repository", () => {
      expect(fixture.name).toBe(`${description.owner}-${description.name}`);
      expect(ownerNames).toContain(description.owner);
    });

    it("has files for every commit and known authors", () => {
      expect(commits.size).toBe(history.commits.length);
      expect(branches).toContain(history.defaultBranch);
      for (const commit of history.commits) {
        expect(existsSync(fixture.commitDirectory(commit.id))).toBe(true);
        expect(users, commit.id).toContain(commit.author);
      }
      for (const tag of history.tags) expect(commits, tag.name).toContain(tag.commit);
    });

    it("only refers to declared users, labels, milestones and branches", () => {
      const labels = new Set(description.labels.map(label => label.name));
      const milestones = new Set(description.milestones.map(milestone => milestone.title));
      for (const user of description.stars) expect(users).toContain(user);
      for (const entry of [...description.issues, ...description.pulls]) {
        expect(users, entry.title).toContain(entry.author);
        for (const label of entry.labels) expect(labels, entry.title).toContain(label);
        if (entry.milestone !== null) expect(milestones, entry.title).toContain(entry.milestone);
        for (const comment of entry.comments) expect(users, entry.title).toContain(comment.author);
      }
      for (const issue of description.issues) {
        for (const assignee of issue.assignees) expect(users).toContain(assignee);
        expect(issue.renamedFrom, issue.title).not.toBe(issue.title);
      }
      for (const pull of description.pulls) {
        expect(branches, pull.title).toContain(pull.head);
        expect(pull.head, pull.title).not.toBe(history.defaultBranch);
        if (pull.retargetedFrom !== undefined) {
          expect(branches, pull.title).toContain(pull.retargetedFrom);
          expect(pull.retargetedFrom, pull.title).not.toBe(history.defaultBranch);
        }
        if (pull.deleteBranch) expect(pull.state, pull.title).toBe("merged");
        if (pull.mergeScheduledBy !== null) {
          expect(users, pull.title).toContain(pull.mergeScheduledBy);
          expect(pull.state, pull.title).toBe("open");
        }
      }
      for (const protection of description.branchProtections) {
        expect(branches).toContain(protection.branch);
        // Forgejo takes the patterns as one string separated by semicolons.
        for (const pattern of protection.protectedFiles) expect(pattern, protection.branch).not.toMatch(/;|^\s*$/);
      }
      // The rules come after the last merged or closed pull request; an open one before it would never be tested
      // against them.
      const firstOpen = description.pulls.findIndex(pull => pull.state === "open");
      const lastEnded = description.pulls.findLastIndex(pull => pull.state !== "open");
      if (description.branchProtections.length > 0 && firstOpen >= 0) expect(firstOpen).toBeGreaterThan(lastEnded);
    });

    it("gives each user at most one of each of Forgejo's default reactions", () => {
      const entries = [...description.issues, ...description.pulls];
      for (const target of [...entries, ...entries.flatMap(entry => entry.comments)]) {
        expect(Array.isArray(target.reactions), target.body).toBe(true);
        for (const reaction of target.reactions) {
          expect(REACTIONS, target.body).toContain(reaction.content);
          expect(new Set(reaction.users).size, `${reaction.content} on ${target.body}`).toBe(reaction.users.length);
          for (const user of reaction.users) expect(users, target.body).toContain(user);
        }
        expect(new Set(target.reactions.map(reaction => reaction.content)).size, target.body).toBe(
          target.reactions.length
        );
      }
    });

    it("gives reviews to other users, and requests them only on open pull requests", () => {
      for (const pull of description.pulls) {
        expect(Array.isArray(pull.reviews), pull.title).toBe(true);
        for (const review of pull.reviews) {
          expect(users, pull.title).toContain(review.author);
          // Forgejo rejects a review of one's own pull request.
          expect(review.author, pull.title).not.toBe(pull.author);
          expect(["approved", "changes_requested", "commented", "requested"], pull.title).toContain(review.state);
          expect(Array.isArray(review.comments), pull.title).toBe(true);
          if (review.state === "requested") {
            expect(pull.state, pull.title).toBe("open");
            expect(review.comments, pull.title).toEqual([]);
          } else if (review.state !== "approved") expect(review.body, pull.title).not.toBe("");
          for (const comment of review.comments) expect(comment.line, pull.title).toBeGreaterThan(0);
        }
      }
    });

    it("gives every workflow run a commit, an actor and log sections for its jobs", () => {
      for (const { name, run, log } of fixture.actionRuns()) {
        expect(commits, name).toContain(run.commit);
        expect(users, name).toContain(run.actor);
        if (run.event === "pull_request")
          expect(
            description.pulls.map(pull => `refs/heads/${pull.head}`),
            name
          ).toContain(run.ref);
        const sections = new FixtureActionLog(log, name);
        for (const job of run.jobs) {
          const steps = job.steps.map(step => step.name);
          for (const section of sections.steps(job.id)) expect(steps, `${name} ${job.id}`).toContain(section.name);
          expect(sections.steps(job.id).length, `${name} ${job.id}`).toBeGreaterThan(0);
        }
      }
    });

    it("gives every artifact a unique name and a file that still exists or has expired by now", () => {
      for (const { name, run } of fixture.actionRuns()) {
        expect(Array.isArray(run.artifacts), name).toBe(true);
        const names = run.artifacts.map(artifact => artifact.name);
        expect(new Set(names).size, name).toBe(names.length);
        for (const artifact of run.artifacts) {
          expect(artifact.name, name).toMatch(/^[\w.-]+$/);
          expect(artifact.path, `${name} ${artifact.name}`).toMatch(/^[\w.-]+(\/[\w.-]+)*$/);
          expect(artifact.content, `${name} ${artifact.name}`).not.toBe("");
          // An expired artifact expired a day after its run; a kept one lasts Forgejo's default 90 days.
          if (artifact.expired) expect(run.daysAgo, `${name} ${artifact.name}`).toBeGreaterThanOrEqual(1);
          else expect(run.daysAgo, `${name} ${artifact.name}`).toBeLessThan(90);
        }
      }
    });
  }
);
