# Word choices and fair starts

[Thomas Snyder's design notes for LinkedIn Wend](https://www.linkedin.com/pulse/unwritten-rules-wend-our-word-discovery-game-linkedin-news-f0p8c) explain why a uniquely solvable grid can still feel unfair: ordinary-looking alternative words can send solvers down paths that cannot finish the grid. The official puzzles favor recognizable words, avoid unnecessary inflections, and offer places to start from visible letters and walls. They use occasional letter-pattern or geometric themes, not just categories.

[PlayWendGame's FAQ](https://www.playwendgame.com/faq) describes its unique-solution check but not the complete word-ranking or construction code. Wordweave uses its own dictionary, grid builder, and verifier, not the reference site's assets or boards.

The previous Wordweave generator chose uniformly within each requested length and accepted the first uniquely solvable board. Its full-cover verifier did not count recognizable-looking dead ends. Version 5 makes three separate choices:

- **Answers:** Favor an editorial list of everyday words. Avoid obvious filler inflections and identical beginning/end words in the same board. Some words that normally occur in plural form, such as SCISSORS, are intentional answers.
- **Board:** Fix a reproducible lengths plan first so the quality check doesn't quietly eliminate three-letter clues. Keep each length distinct. Check for an entry of up to seven letters whose starting tile has fewer exits and look for fewer competing paths with shown lengths. Search has a fixed budget and can return the highest-ranked verified board if no candidate reaches the preferred threshold.
- **Verification:** Keep the broader lexicon for checking. Reject any grid that has more than one exact cover in that lexicon. Count decoys separately: a path in the verifier's lexicon with a shown length that isn't an answer's intended path. This is a useful proxy for misleading starts, not a claim about how distracting each player finds a word.

Versions 1–4 are kept exactly for existing links and saves. Compare generator changes on the same deterministic seed sample before changing an answer list or threshold. Theme experiments should favor discoverable letter or path patterns rather than forcing answers into a semantic category.
