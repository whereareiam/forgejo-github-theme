import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const script = readFileSync(new URL("../public/assets/js/repo-file-age.js", import.meta.url), "utf8");
const now = Date.parse("2026-12-01T12:00:00Z");
const day = 24 * 60 * 60 * 1000;

/** A relative-time element in an age cell, with the inline style the script writes. */
class Label {
  title = "";
  className = "";
  classList = { contains: (name: string) => this.className === name };
  append(time: { parentElement: Label }) {
    time.parentElement = this;
  }
  replaceWith() {}
}

function date(datetime: string) {
  const style = new Map<string, string>();
  let writes = 0;
  return {
    datetime,
    dataset: { tooltipContent: "" },
    parentElement: new Label(),
    replaceWith() {},
    getAttribute: () => datetime,
    style: {
      getPropertyValue: (name: string) => style.get(name) ?? "",
      setProperty: (name: string, value: string) => {
        writes++;
        style.set(name, value);
      },
    },
    clear: () => style.clear(),
    writes: () => writes,
    age: () => [style.get("--theme-file-age-heat"), style.get("--theme-file-age-dim")],
  };
}

function run(dates: ReturnType<typeof date>[]) {
  let changed = () => {};
  const table = { querySelectorAll: (selector: string) => (selector.includes(".age") ? dates : []) };
  runInNewContext(script, {
    document: {
      createElement: () => new Label(),
      getElementById: (id: string) => (id === "repo-files-table" ? table : null),
    },
    MutationObserver: class {
      constructor(callback: () => void) {
        changed = callback;
      }
      observe() {}
    },
    Date: class extends Date {
      static override now() {
        return now;
      }
    },
  });
  return { changed: () => changed() };
}

const ago = (ms: number) => new Date(now - ms).toISOString();

describe("file age colours", () => {
  it("gives the last 2,000,000,000 ms ten steps from full orange to none, as Refined GitHub", () => {
    const step = 200_000_000;
    const dates = [0, 1, step, step + 1, 2 * step + 1, 5 * step, 9 * step - 1, 9 * step + 1, 10 * step, 20 * day].map(
      ms => date(ago(ms))
    );
    run(dates);
    expect(dates.map(item => item.age())).toEqual([
      ["100%", "0"],
      ["100%", "0"],
      ["100%", "0"],
      ["90%", "0"],
      ["80%", "0"],
      ["60%", "0"],
      ["20%", "0"],
      ["0%", "0"],
      ["0%", "0"],
      ["20%", "0"],
    ]);
  });

  it("keeps dates up to four months muted and dims older ones, more after a year", () => {
    const month = 30 * day;
    const dates = [2 * month, 4 * month, 4 * month + 1, 12 * month, 12 * month + 1, 5 * 12 * month].map(ms =>
      date(ago(ms))
    );
    run(dates);
    expect(dates.map(item => item.age())).toEqual([
      ["0%", "0"],
      ["0%", "0"],
      ["0%", "0.2"],
      ["0%", "0.2"],
      ["0%", "0.4"],
      ["0%", "0.4"],
    ]);
  });

  it("colours dates that arrive later and restores a style a morph removed without measuring the age again", () => {
    const shown = date(ago(1000));
    const dates = [shown];
    const { changed } = run(dates);
    const loaded = date(ago(25 * 30 * day));
    dates.push(loaded);
    shown.clear();
    changed();
    expect(shown.age()).toEqual(["100%", "0"]);
    expect(loaded.age()).toEqual(["0%", "0.4"]);
    const writes = shown.writes() + loaded.writes();
    changed();
    expect(shown.writes() + loaded.writes()).toBe(writes);
  });

  it("leaves dates it cannot read alone", () => {
    const dates = [date("not a date")];
    run(dates);
    expect(dates[0].age()).toEqual([undefined, undefined]);
  });
});

it("uses the localized date as a native title and refreshes it when a file row changes", () => {
  const time = date(ago(day));
  const { changed } = run([time]);
  time.dataset.tooltipContent = "Nov 30, 2026, 12:00 PM UTC";
  changed();
  const first = time.parentElement;
  expect(first.className).toBe("repo-file-time");
  expect(first.title).toBe(time.dataset.tooltipContent);
  changed();
  expect(time.parentElement).toBe(first);
  time.dataset.tooltipContent = "1. Dez. 2026, 13:00 MEZ";
  changed();
  expect(time.parentElement.title).toBe(time.dataset.tooltipContent);
});
