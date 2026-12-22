import type { messages } from './en';

export type Language = 'pl' | 'en';
export type MessageKey = keyof typeof messages;
type Messages = Record<string, string>;
type Values = Record<string, string | number | null | undefined>;

type Name<Text extends string> = Text extends `${string}{${infer Key}}${infer Rest}`
  ? (Key extends '...' ? never : Key) | Name<Rest>
  : never;
type Args<Key extends string> = [Name<Key>] extends [never]
  ? []
  : [values: Record<Name<Key>, string | number | null | undefined>];

const PLACEHOLDER = /\{(\w+)\}/g;

export let language: Language = 'pl';
export let locale = 'pl-PL';
let dictionary: Messages | null = null;
let serverPatterns: { pattern: RegExp; names: string[]; translation: string }[] = [];

/**
 * Sets the language for the whole page. Call it before importing modules that use `t`,
 * because many of them build their texts at import time. Changing the language means loading the page again.
 */
export function startLanguage(next: Language, messages: Messages | null = null, serverMessages: Messages = {}) {
  language = next;
  locale = next === 'en' ? 'en-GB' : 'pl-PL';
  dictionary = messages && { ...serverMessages, ...messages };
  serverPatterns = Object.entries(serverMessages).filter(([text]) => text.includes('{')).map(([text, translation]) => ({
    pattern: new RegExp(`^${text.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(PLACEHOLDER, '(.+)')}$`),
    names: [...text.matchAll(PLACEHOLDER)].map(match => match[1]),
    translation,
  }));
}

function fill(text: string, values: Values) {
  return text.replace(PLACEHOLDER, (_, name: string) => String(values[name] ?? ''));
}

/** Returns the text in the current language. The key is the Polish text itself. */
export function t<Key extends MessageKey>(key: Key, ...[values]: Args<Key>): string {
  const text = dictionary?.[key] ?? key;
  return values ? fill(text, values) : text;
}

/** Translates a text that comes from the API. Unknown texts, such as room content, stay as they are. */
export function serverText(text: string): string {
  if (!dictionary) return text;
  if (Object.hasOwn(dictionary, text)) return dictionary[text];
  for (const { pattern, names, translation } of serverPatterns) {
    const match = pattern.exec(text);
    if (match) return fill(translation, Object.fromEntries(names.map((name, index) => [name, match[index + 1]])));
  }
  return text;
}
