import { readFileSync } from "fs";
import { parse, stringify, Selector, SelectorType } from ".";
import { tests } from "./__fixtures__/tests";

describe("Stringify & re-parse", () => {
    describe("Own tests", () => {
        for (const [selector, expected, message] of tests) {
            test(`${message} (${selector})`, () => {
                expect(parse(stringify(expected))).toStrictEqual(expected);
            });
        }
    });

    it("Collected Selectors (qwery, sizzle, nwmatcher)", () => {
        const out = JSON.parse(
            readFileSync(`${__dirname}/__fixtures__/out.json`, "utf8")
        );
        for (const s of Object.keys(out)) {
            expect(parse(stringify(out[s]))).toStrictEqual(out[s]);
        }
    });
});

describe("Stringify", () => {
    it("should stringify deeply nested pseudo-selectors", () => {
        const depth = 100_000;
        let selector: Selector[][] = [
            [{ type: SelectorType.Tag, name: "a", namespace: null }],
        ];

        for (let level = 0; level < depth; level++) {
            selector = [
                [{ type: SelectorType.Pseudo, name: "is", data: selector }],
            ];
        }

        expect(stringify(selector)).toBe(
            `${":is(".repeat(depth)}a${")".repeat(depth)}`
        );
    });
});

describe("Stringify CSS spec compliance", () => {
    const escapeCases: [string, string, string][] = [
        ["a=b", String.raw`a\=b`, "equals sign"],
        ["a&b", String.raw`a\&b`, "ampersand"],
        ["a{b}c", String.raw`a\{b\}c`, "braces"],
        ["a?b", String.raw`a\?b`, "question mark"],
        ["a@b", String.raw`a\@b`, "at sign"],
        ["a`b", String.raw`a\`b`, "backtick"],
    ];

    it.each(escapeCases)("%s → %s (%s)", (name, expected) => {
        const ast = [
            [{ type: SelectorType.Tag as const, name, namespace: null }],
        ];
        expect(stringify(ast)).toBe(expected);
        expect(parse(stringify(ast))).toStrictEqual(ast);
    });

    it("does not emit raw rule boundaries for escaped input", () => {
        expect(stringify(parse(String.raw`.scope\{\} body`))).toBe(
            String.raw`.scope\{\} body`
        );
        expect(stringify(parse(String.raw`\@media`))).toBe(String.raw`\@media`);
    });
});

describe("Stringify round-trips special characters in identifiers", () => {
    const selectors = [
        String.raw`.x\&y`,
        String.raw`[data-foo\=bar]`,
        String.raw`.a\{b\}c`,
        String.raw`#a\?b`,
        String.raw`.a\@b`,
    ];
    it.each(selectors)("%s", (selector) => {
        const original = parse(selector);
        const roundTripped = parse(stringify(original));
        expect(roundTripped).toStrictEqual(original);
    });
});
