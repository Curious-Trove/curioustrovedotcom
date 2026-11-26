// Which studio this is. The web release build (tools/release-web.sh) checks that the
// newest heading in CHANGELOG.md is this version, so the two never drift apart.
export const VERSION = '1.0.0';
export const RELEASED = '2026-11-18';
// A channel name ('experimental', 'beta') shows beside the version and adds the note about an
// early version to the Help menu; a stable release has none.
export const CHANNEL = '';
export const FEEDBACK = {
  forum: 'https://curioustrove.itch.io/octoshaper/community',
  email: 'mailto:contact@curioustrove.com?subject=OctoShaper%20Studio%20feedback',
};
