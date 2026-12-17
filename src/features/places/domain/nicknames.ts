import WORDS from './nicknames.json' with { type: 'json' };

const wordAt = (words: readonly string[], draw: number): string => words[Math.floor(draw * words.length)] ?? '';

const nicknameOf = (animal: number, place: number): string => `${wordAt(WORDS.animals, animal)} ${wordAt(WORDS.places, place)}`;

export { nicknameOf };
