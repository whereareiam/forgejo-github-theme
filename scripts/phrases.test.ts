import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  buildPhraseTemplate,
  forgejoWordingTemplate,
  languageRules,
  placeholdersOf,
  pluralForms,
  readPhrases,
  selectPluralForm,
  type Phrase,
} from "./phrases.ts";

const phrases = readPhrases(join(import.meta.dirname, "..", "locales"));
const english = phrases["en-US"];
const textsOf = (phrase: Phrase): string[] => (typeof phrase === "string" ? [phrase] : Object.values(phrase));

describe("theme phrases", () => {
  it("cover every language Forgejo enables by default", () => {
    expect(Object.keys(phrases).sort()).toEqual(Object.keys(languageRules).sort());
  });

  for (const [language, entries] of Object.entries(phrases)) {
    describe(language, () => {
      it("has exactly the English keys", () => {
        expect(Object.keys(entries).sort()).toEqual(Object.keys(english).sort());
      });

      it("words a phrase as English does: one string, or a plural with the language's forms", () => {
        for (const [key, phrase] of Object.entries(entries)) {
          expect(typeof phrase, key).toBe(typeof english[key]);
          if (typeof phrase !== "string")
            expect(Object.keys(phrase).sort(), key).toEqual([...pluralForms(language)].sort());
        }
      });

      it("uses the placeholders English uses", () => {
        for (const [key, phrase] of Object.entries(entries)) {
          const expected = placeholdersOf(textsOf(english[key])[0]);
          for (const text of textsOf(phrase)) expect(placeholdersOf(text), `${key}: ${text}`).toEqual(expected);
        }
      });

      it("has no empty phrase", () => {
        for (const [key, phrase] of Object.entries(entries))
          for (const text of textsOf(phrase)) expect(text.trim(), key).not.toBe("");
      });
    });
  }

  it("picks Forgejo's plural forms", () => {
    expect([0, 1, 2].map(n => selectPluralForm("en-US", n))).toEqual(["other", "one", "other"]);
    expect([0, 1, 2].map(n => selectPluralForm("fr-FR", n))).toEqual(["one", "one", "other"]);
    expect([1, 2, 5, 11, 21, 22, 25].map(n => selectPluralForm("ru-RU", n))).toEqual([
      "one",
      "few",
      "many",
      "many",
      "one",
      "few",
      "many",
    ]);
    expect([1, 2, 5, 22].map(n => selectPluralForm("pl-PL", n))).toEqual(["one", "few", "many", "few"]);
    expect([1, 3, 5].map(n => selectPluralForm("cs-CZ", n))).toEqual(["one", "few", "other"]);
    expect([1, 2, 3, 5, 101].map(n => selectPluralForm("sl", n))).toEqual(["one", "two", "few", "other", "one"]);
    expect([0, 1, 2, 11, 21].map(n => selectPluralForm("lv-LV", n))).toEqual(["zero", "one", "other", "zero", "one"]);
    expect([1, 7].map(n => selectPluralForm("ja-JP", n))).toEqual(["other", "other"]);
  });

  it("leave the templates pack with Forgejo's wording", () => {
    expect(forgejoWordingTemplate.replace(/\{\{\/\*.*?\*\/\}\}/s, "").trim()).toBe("{{.Fallback -}}");
  });

  it("compile into one template with every language and the fallback", () => {
    const template = buildPhraseTemplate(phrases);
    for (const language of Object.keys(phrases)) expect(template).toContain(`eq $lang "${language}"`);
    expect(template).toContain("{{.Fallback}}");
    // Everything it prints is an action's value, which html/template escapes for the context of each call: content,
    // or an attribute value such as an aria-label. Text written into the template would be parsed as markup of that
    // context instead, and markup in an attribute fails to escape (#209's dates broke repo/home that way).
    expect(template.replace(/\{\{.*?\}\}/gs, "")).toMatch(/^\s*$/);
  });

  describe("render a moment", () => {
    const render = (text: string) => buildPhraseTemplate({ "en-US": { ...english, key: text } });
    const element = (year: string) =>
      `{{HTMLFormat \`<absolute-date${year} month="short" day="numeric" date="%s">%s</absolute-date>\` (.When.AsTime.Format "2006-01-02T15:04:05Z07:00") (.When.AsTime.Format "2006-01-02")}}`;
    const absolute = `{{if ne .When.AsTime.Year .Now.Year}}${element(' year="numeric"')}{{else}}${element("")}{{end}}`;

    it("within 30 days as Forgejo's relative time, before that as a date after its prefix", () => {
      expect(render("opened {when|on}")).toContain(
        `{{"opened "}}{{if .When.AsTime.Before (.Now.AddDate 0 0 -30)}}{{"on "}}${absolute}{{else}}{{DateUtils.TimeSince .When}}{{end}}`
      );
    });

    it("without a prefix when it has none", () => {
      expect(render("{when} に更新")).toContain(
        `{{if .When.AsTime.Before (.Now.AddDate 0 0 -30)}}${absolute}{{else}}{{DateUtils.TimeSince .When}}{{end}}{{" に更新"}}`
      );
    });

    it("as the placeholder when, whatever its prefix", () => {
      expect(placeholdersOf("{author} opened {when|on}")).toEqual(["author", "when"]);
      expect(placeholdersOf("{author} hat {when|am} eröffnet")).toEqual(placeholdersOf("{when} {author}"));
    });

    it("leaves {date} a plain placeholder, the date its caller rendered", () => {
      // "Due by {date}" and "Commits on {date}" pass an already rendered date; it must not need a When.
      expect(render("Due by {date}")).toContain('{{"Due by "}}{{.Date}}');
      expect(render("Due by {date}")).toMatch(
        /eq .Key "key" -\}\}\{\{- \$found = true -\}\}\{\{"Due by "\}\}\{\{.Date\}\}\n/
      );
    });

    it("quotes the prefix as text and refuses one on another placeholder", () => {
      expect(render('{when|<b>"on"</b>}')).toContain(`{{${JSON.stringify('<b>"on"</b> ')}}}`);
      expect(() => render("{time|on}")).toThrow("Only {when} takes a prefix");
    });
  });
});
