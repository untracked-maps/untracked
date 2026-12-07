const MODES = ['walk', 'bike', 'transit', 'car'] as const;

type Mode = (typeof MODES)[number];

export { MODES, type Mode };
