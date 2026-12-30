// Public defaults; replace the entire QUOTES array to customize the rotation.
export const QUOTES = [
  {"text": "The dew falleth on the grass when the night is most silent.", "author": "Friedrich Nietzsche", "source": "Thus Spake Zarathustra · XLIV, The Stillest Hour · trans. Thomas Common", "sourceUrl": "https://www.gutenberg.org/files/1998/1998-h/1998-h.htm"},
  {"text": "The thirty spokes unite in the one nave; but it is on the empty space (for the axle), that the use of the wheel depends.", "author": "Laozi", "source": "Tao Te Ching · chapter 11 · trans. James Legge", "sourceUrl": "https://www.gutenberg.org/files/216/216-h/216-h.htm"},
  {"text": "For the perfect man employs his mind as a mirror. It grasps nothing: it refuses nothing. It receives, but does not keep.", "author": "Zhuangzi", "source": "How to Govern · chapter VII · trans. Herbert A. Giles", "sourceUrl": "https://www.gutenberg.org/cache/epub/59709/pg59709-images.html"},
];

// Existing fictional timed preview, not part of the default rotation.
export const DEMO_QUOTE = {
    lyric: true,
    text: 'Set the dial to midnight\nWatch the signal climb\nLeave a light beside the channel',
    author: 'Stream Overlay',
    source: 'Demo',
    wordStarts: [0, 0.30, 0.55, 1.04, 1.40, 2.80, 3.10, 3.42, 4.18, 5.85, 6.15, 6.34, 7.08, 7.53, 7.80],
    wordReleases: {4: 2.10, 8: 5.2, 14: 8.80},
    songSeconds: 10.25,
  };
