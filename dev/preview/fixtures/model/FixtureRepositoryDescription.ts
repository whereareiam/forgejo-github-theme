export interface FixtureRepositoryDescription {
  readonly owner: string;
  readonly name: string;
  readonly description: string;
  readonly website: string;
  readonly topics: readonly string[];
  readonly createdDaysAgo: number;
  readonly stars: readonly string[];
  readonly labels: readonly FixtureLabel[];
  readonly milestones: readonly FixtureMilestone[];
  readonly issues: readonly FixtureIssue[];
  readonly pulls: readonly FixturePull[];
  readonly branchProtections: readonly FixtureBranchProtection[];
  readonly releases: readonly FixtureRelease[];
  readonly packages: readonly FixturePackage[];
}

export interface FixtureLabel {
  readonly name: string;
  readonly color: string;
  readonly description: string;
}

export interface FixtureMilestone {
  readonly title: string;
  readonly description: string;
  readonly state: "open" | "closed";
  readonly dueInDays: number;
}

/** Users who reacted with one emoji, named as in Forgejo's allowed reactions, such as `+1` or `rocket`. */
export interface FixtureReaction {
  readonly content: string;
  readonly users: readonly string[];
}

export interface FixtureComment {
  readonly author: string;
  readonly daysAgo: number;
  readonly body: string;
  readonly reactions: readonly FixtureReaction[];
}

export interface FixtureIssue {
  readonly title: string;
  /** The title the issue was opened with. The seeder renames it to `title`, which adds a title change to the timeline. */
  readonly renamedFrom?: string;
  readonly body: string;
  readonly author: string;
  readonly labels: readonly string[];
  readonly milestone: string | null;
  readonly assignees: readonly string[];
  readonly state: "open" | "closed";
  readonly daysAgo: number;
  readonly reactions: readonly FixtureReaction[];
  readonly comments: readonly FixtureComment[];
}

export interface FixturePull {
  readonly title: string;
  readonly body: string;
  readonly author: string;
  readonly head: string;
  /** The branch the pull request was opened against. The seeder retargets it to the default branch, which adds a
   * target branch change to the timeline. */
  readonly retargetedFrom?: string;
  readonly labels: readonly string[];
  readonly milestone: string | null;
  readonly state: "open" | "closed" | "merged";
  /** Deletes a merged pull request's branch with the merge, which adds a branch deletion to the timeline. */
  readonly deleteBranch?: boolean;
  readonly daysAgo: number;
  readonly reactions: readonly FixtureReaction[];
  readonly comments: readonly FixtureComment[];
  readonly reviews: readonly FixtureReview[];
  /** The user who scheduled the merge for when the required checks succeed, after branch protection is in place. */
  readonly mergeScheduledBy: string | null;
}

/**
 * A review of a pull request: `approved`, `changes_requested` and `commented` are submitted reviews with a body, which
 * only an approval may leave empty, each of whose comments starts a conversation on a line of the new file; `requested`
 * asks the reviewer for one that has not come yet.
 */
export interface FixtureReview {
  readonly author: string;
  readonly state: "approved" | "changes_requested" | "commented" | "requested";
  readonly daysAgo: number;
  readonly body: string;
  readonly comments: readonly FixtureReviewComment[];
}

export interface FixtureReviewComment {
  readonly path: string;
  readonly line: number;
  readonly body: string;
}

/** A branch protection rule, added after the last merged or closed pull request and before the open ones. */
export interface FixtureBranchProtection {
  readonly branch: string;
  readonly requiredApprovals: number;
  /** Required check contexts, such as `CI / test (pull_request)` for a workflow run's job. */
  readonly statusChecks: readonly string[];
  /** Glob patterns of files a pull request may not change without an administrator, such as `.forgejo/workflows/*.yml`. */
  readonly protectedFiles: readonly string[];
}

export interface FixtureRelease {
  readonly tag: string;
  readonly name: string;
  readonly body: string;
  readonly draft: boolean;
  readonly prerelease: boolean;
  readonly daysAgo: number;
  readonly assets: readonly FixtureFile[];
}

export interface FixtureFile {
  readonly name: string;
  readonly content: string;
}

export interface FixturePackage {
  readonly type: "generic";
  readonly name: string;
  readonly version: string;
  readonly file: string;
  readonly content: string;
}
