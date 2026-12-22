/**
 * @jest-environment node
 */
import fs from 'fs';
import path from 'path';
import ts from 'typescript';
import { detectLocale } from '../lib/detectLocale';

const root = path.resolve(__dirname, '..');
const LOCALES = ['en', 'ru', 'kk'] as const;
const PLURAL = /_(zero|one|two|few|many|other)$/;

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    if (typeof value === 'string') all[prefix + key] = value;
    else Object.assign(all, flatten(value, `${prefix}${key}.`));
    return all;
  }, {});
}

const dictionaries = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    flatten(
      JSON.parse(
        fs.readFileSync(path.join(root, 'public/locales', locale, 'common.json'), 'utf8'),
      ) as Tree,
    ),
  ]),
);
const baseKeys = (locale: string) =>
  [...new Set(Object.keys(dictionaries[locale]).map((key) => key.replace(PLURAL, '')))].sort();
const known = new Set(baseKeys('en'));

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const files = ['pages', 'components', 'lib'].flatMap((dir) => sources(path.join(root, dir)));

function visit(file: string, check: (node: ts.Node) => void) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const walk = (node: ts.Node) => {
    check(node);
    node.forEachChild(walk);
  };
  walk(source);
}

describe('dictionaries', () => {
  it.each(['ru', 'kk'])('%s has the same keys as English', (locale) => {
    expect(baseKeys(locale)).toEqual(baseKeys('en'));
  });

  it.each(LOCALES)('%s has every plural form its grammar needs and no empty text', (locale) => {
    const categories = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    for (const key of Object.keys(dictionaries[locale])) {
      expect(dictionaries[locale][key].trim()).not.toBe('');
      if (!PLURAL.test(key)) continue;
      for (const category of categories) {
        expect(dictionaries[locale]).toHaveProperty([`${key.replace(PLURAL, '')}_${category}`]);
      }
    }
  });

  it.each(['ru', 'kk'])('%s keeps the placeholders of English', (locale) => {
    const names = (text: string) => [...new Set(text.match(/{{\w+}}/g) ?? [])].sort();
    for (const [key, text] of Object.entries(dictionaries.en)) {
      if (PLURAL.test(key)) continue;
      expect([key, names(dictionaries[locale][key])]).toEqual([key, names(text)]);
    }
  });
});

describe('the interface', () => {
  it('takes all its text from the dictionaries', () => {
    const allowed = new Set(['FairPathAdam', 'F']);
    const attributes = new Set(['placeholder', 'aria-label', 'title', 'alt', 'label', 'hint']);
    const found: string[] = [];
    for (const file of files) {
      visit(file, (node) => {
        let text: string | null = null;
        if (ts.isJsxText(node)) text = node.text.trim();
        else if (
          ts.isJsxAttribute(node) &&
          attributes.has(node.name.getText()) &&
          node.initializer &&
          ts.isStringLiteral(node.initializer)
        ) {
          text = node.initializer.text;
        } else if (
          (ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) &&
          /\p{Script=Cyrillic}/u.test(node.text)
        ) {
          text = node.text;
        }
        if (text && /\p{L}/u.test(text) && !allowed.has(text)) {
          found.push(`${path.relative(root, file)}: ${text}`);
        }
      });
    }
    expect(found).toEqual([]);
  });

  it('asks only for keys that exist', () => {
    const namespaces = new Set([...known].map((key) => key.split('.')[0]));
    const missing: string[] = [];
    for (const file of files) {
      visit(file, (node) => {
        if (!ts.isStringLiteral(node)) return;
        const match = /^([a-z]+)\.[A-Za-z_][\w.]*$/.exec(node.text);
        if (match && namespaces.has(match[1]) && !known.has(node.text)) {
          missing.push(node.text);
        }
      });
    }
    expect(missing).toEqual([]);
  });

  it('has the keys that are built at run time', () => {
    const virtues = ['honesty', 'justice', 'responsibility'];
    const expected = [
      ...virtues.flatMap((virtue) => [`virtues.${virtue}`, `virtues.${virtue}Hint`]),
      ...['lobby', 'in_progress', 'paused', 'finished', 'archived'].map((s) => `rooms.status.${s}`),
      ...['create', 'answer', 'rate', 'win'].flatMap((s) => [`home.how.${s}.title`, `home.how.${s}.text`]),
      ...['answer', 'review', 'results'].map((s) => `game.steps.${s}`),
      ...['answered', 'answering', 'rated', 'rating'].map((s) => `game.who.${s}`),
    ];
    expect(expected.filter((key) => !known.has(key))).toEqual([]);
  });

  it('can explain every error the server sends a player', () => {
    const backend = path.resolve(root, '../backend/src');
    const live = [
      'socket/server.ts',
      'server/gameLogic.ts',
      'services/roomService.ts',
      'services/profileService.ts',
      ...fs.readdirSync(path.join(backend, 'routes')).map((name) => `routes/${name}`),
    ];
    // Reachable only through the earlier engine, the appeals or a server defect.
    const internal = /appeal|^round_(limit|in|not_(found|initialized))|^rating_|^config_|feedback|^message_|^nickname|^bio_|^display_name|^invalid_(age|rating)|^player_(mismatch|not_(assigned|found))|^review_assignment|^not_supported|^(list|leave|delete|ready|config_update|game_)\w*_failed$|^game_(session|not_started)|^final_results|^stats_|^round_not_started|^room_not_(active|paused)|^same_email|^invalid_(locale|translation)/;
    const codes = new Set<string>();
    for (const name of live) {
      const text = fs.readFileSync(path.join(backend, name), 'utf8');
      for (const match of text.matchAll(/(?:new Error\(|error: |code: )'([a-z]+(?:_[a-z]+)+|unauthorized|forbidden)'/g)) {
        codes.add(match[1]);
      }
    }
    expect([...codes].filter((code) => !internal.test(code) && !known.has(`errors.${code}`))).toEqual([]);
  });
});

describe('language detection', () => {
  it('prefers the remembered choice, then the browser, then English', () => {
    expect(detectLocale('kk', 'ru-RU,ru;q=0.9')).toBe('kk');
    expect(detectLocale(undefined, 'de-DE,kk;q=0.8,ru;q=0.9')).toBe('ru');
    expect(detectLocale(undefined, 'kk-KZ')).toBe('kk');
    expect(detectLocale('kz', 'fr-FR')).toBe('en');
    expect(detectLocale(undefined, null)).toBe('en');
  });
});
