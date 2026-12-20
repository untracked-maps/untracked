const COLOURS = ['classic', 'green', 'orange', 'violet', 'red'] as const;

type Colour = (typeof COLOURS)[number];

export { COLOURS, type Colour };
